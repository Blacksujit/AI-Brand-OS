/**
 * The fact vault (spec 001): answers the author gave, kept in their browser as facts.
 * Pure: no window, Date or crypto. Clock and ids are passed in (plan ADR-002).
 */

import type { FixAnswer } from "@/lib/fix/schema";

/** One thing the author said happened (data-model.md `Fact`). */
export interface Fact {
  id: string;
  /** The answer as given; editable. */
  text: string;
  /** The interview question it answered; not editable. */
  question: string;
  /** ISO time the answer was saved; unchanged by edits. */
  givenAt: string;
  /** ISO time of the last edit; absent when never edited. Decides which device's text wins when both have this fact. */
  editedAt?: string;
}

/** Everything stored under one localStorage key (data-model.md `Vault`). */
export interface Vault {
  version: 1;
  facts: Fact[];
}

/** A fact as one rewrite request carries it: no id, no date. */
export interface RewriteFact {
  text: string;
  question: string;
}

// textMax mirrors FIX_ANSWER_MAX and questionMax the `ask` max in lib/fix/schema.ts (no value imports here).
export const VAULT_LIMITS = {
  freeFacts: 10,
  perRequest: 12,
  textMax: 400,
  questionMax: 300,
  fileBytesMax: 1_000_000,
} as const;

export function emptyVault(): Vault {
  return { version: 1, facts: [] };
}

function norm(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Duplicate identity: same answer to the same question, ignoring case and spacing (research R3). */
export function factKey(fact: Pick<Fact, "text" | "question">): string {
  return `${norm(fact.question)}\u0000${norm(fact.text)}`;
}

function boundedText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= 1 && text.length <= max ? text : null;
}

/** A fact without its id: what an export file carries back in (contracts/vault-file.md). */
export type FactFields = Omit<Fact, "id" | "editedAt">;

/** Text, question and date of one fact, trimmed, or null if any breaks its rule. Shared by storage and import. */
export function parseFactFields(raw: unknown): FactFields | null {
  if (typeof raw !== "object" || raw === null) return null;
  const fact = raw as Record<string, unknown>;
  const text = boundedText(fact.text, VAULT_LIMITS.textMax);
  const question = boundedText(fact.question, VAULT_LIMITS.questionMax);
  const givenAt = typeof fact.givenAt === "string" && !Number.isNaN(Date.parse(fact.givenAt)) ? fact.givenAt : null;
  if (text === null || question === null || givenAt === null) return null;
  return { text, question, givenAt };
}

/** One stored fact, or null if any field breaks its rule. Unknown fields are dropped. */
export function parseFact(raw: unknown): Fact | null {
  const fields = parseFactFields(raw);
  if (fields === null) return null;
  const { id, editedAt } = raw as Record<string, unknown>;
  if (typeof id !== "string" || id.length === 0) return null;
  const edited = typeof editedAt === "string" && !Number.isNaN(Date.parse(editedAt)) ? { editedAt } : {};
  return { id, ...fields, ...edited };
}

/** This id, or the first free one made from it. The same on every device, so two devices repair a vault alike. */
export function freeId(id: string, taken: ReadonlySet<string>): string {
  let free = id;
  for (let n = 2; taken.has(free); n++) free = `${id}-${n}`;
  return free;
}

/** Stored JSON → Vault; damaged data, an unknown version or any invalid fact is null (loads as empty). */
export function parseVault(raw: unknown): Vault | null {
  if (typeof raw !== "object" || raw === null) return null;
  const vault = raw as Record<string, unknown>;
  if (vault.version !== 1 || !Array.isArray(vault.facts)) return null;
  const facts: Fact[] = [];
  // An earlier sync could store two facts under one id; removing one then removed both.
  const ids = new Set<string>();
  for (const item of vault.facts) {
    const fact = parseFact(item);
    if (fact === null) return null;
    const id = freeId(fact.id, ids);
    ids.add(id);
    facts.push({ ...fact, id });
  }
  return { version: 1, facts };
}

/** The part of an interview answer a fact keeps. */
export type AskedAnswer = Pick<FixAnswer, "ask" | "answer">;

/** Answered interview questions → facts; empty answers are skipped (FR-002, US1 #3). */
export function factsFromAnswers(answers: readonly AskedAnswer[], now: string, newId: () => string): Fact[] {
  const facts: Fact[] = [];
  for (const { ask, answer } of answers) {
    const text = answer.trim();
    if (text.length === 0) continue;
    facts.push({ id: newId(), text, question: ask.trim(), givenAt: now });
  }
  return facts;
}

/** The saved facts that are these answers. One whose text was edited since is no longer the same answer. */
export function factsOfAnswers(facts: readonly Fact[], answers: readonly AskedAnswer[]): Fact[] {
  const given = new Set(answers.map(({ ask, answer }) => factKey({ question: ask, text: answer })));
  return facts.filter((fact) => given.has(factKey(fact)));
}

/** How many of these answers are not saved yet. */
export function answersToKeep(facts: readonly Fact[], answers: readonly AskedAnswer[]): number {
  const saved = new Set(facts.map(factKey));
  return answers.filter(({ ask, answer }) => answer.trim() !== "" && !saved.has(factKey({ question: ask, text: answer }))).length;
}

/** What one save or import did; the UI shows these counts and opens the paywall when `notKept > 0`. */
export interface AddFactsResult {
  vault: Vault;
  added: number;
  duplicates: number;
  notKept: number;
}

/**
 * Adds facts in the order given. Duplicates of the vault or of earlier ones in the batch are skipped
 * first; new facts then fill the vault up to `limit` facts, and the rest count as `notKept`
 * (FR-004, FR-010, research R7). Pro passes `limit: Infinity`.
 */
export function addFacts(vault: Vault, incoming: readonly Fact[], { limit }: { limit: number }): AddFactsResult {
  const seen = new Set(vault.facts.map(factKey));
  const facts = [...vault.facts];
  let added = 0;
  let duplicates = 0;
  let notKept = 0;
  for (const fact of incoming) {
    const key = factKey(fact);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    if (facts.length >= limit) {
      notKept++;
      continue;
    }
    facts.push(fact);
    added++;
  }
  return { vault: { version: 1, facts }, added, duplicates, notKept };
}

/** Always after the edit it replaces: a device whose clock runs behind would otherwise lose its newer text in a merge. */
function editTimeAfter(previous: string | undefined, now: string): string {
  const last = previous ? Date.parse(previous) : 0;
  return Date.parse(now) > last ? now : new Date(last + 1).toISOString();
}

/** Why an edit was refused; the sheet keeps the old text and shows the matching message. */
export type EditFactProblem = "empty" | "tooLong" | "missing";

/**
 * Replaces one fact's text, trimmed, and notes when; the question and date stay (FR-005, US3 #1, #3). An edit that
 * matches another fact is allowed (plan, conflict note 3).
 */
export function editFact(vault: Vault, id: string, text: string, now: string): { vault: Vault } | { problem: EditFactProblem } {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { problem: "empty" };
  if (trimmed.length > VAULT_LIMITS.textMax) return { problem: "tooLong" };
  if (!vault.facts.some((fact) => fact.id === id)) return { problem: "missing" };
  return {
    vault: { version: 1, facts: vault.facts.map((fact) => (fact.id === id ? { ...fact, text: trimmed, editedAt: editTimeAfter(fact.editedAt, now) } : fact)) },
  };
}

/** The vault without the fact with this id; an unknown id changes nothing (FR-005, US3 #2). */
export function deleteFact(vault: Vault, id: string): Vault {
  return { version: 1, facts: vault.facts.filter((fact) => fact.id !== id) };
}
