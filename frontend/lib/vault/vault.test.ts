// Run: node --test lib/vault/vault.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { FixAnswer } from "@/lib/fix/schema";
import {
  addFacts,
  answersToKeep,
  deleteFact,
  editFact,
  emptyVault,
  factKey,
  factsFromAnswers,
  factsOfAnswers,
  parseVault,
  VAULT_LIMITS,
  type Fact,
  type Vault,
} from "./vault.ts";
import { freeAllowance, selectFacts, toRewriteFacts } from "./select.ts";
import { buildVaultFile, exportFileName, parseVaultFile } from "./file.ts";

const FACT: Fact = {
  id: "a1",
  text: "Cut onboarding from 14 days to 4",
  question: "What changed for them?",
  givenAt: "2026-12-01T09:00:00.000Z",
};

test("parseVault keeps a valid vault and drops unknown fields", () => {
  const parsed = parseVault({ version: 1, facts: [{ ...FACT, extra: "x" }], other: true });
  assert.deepEqual(parsed, { version: 1, facts: [FACT] });
});

test("parseVault accepts an empty vault", () => {
  assert.deepEqual(parseVault(emptyVault()), { version: 1, facts: [] });
});

test("parseVault rejects damaged data, unknown versions and invalid facts", () => {
  for (const raw of [
    null,
    "text",
    42,
    { version: 2, facts: [] },
    { version: 1, facts: "no" },
    { version: 1, facts: [{ ...FACT, text: "" }] },
    { version: 1, facts: [{ ...FACT, text: "x".repeat(VAULT_LIMITS.textMax + 1) }] },
    { version: 1, facts: [{ ...FACT, question: "x".repeat(VAULT_LIMITS.questionMax + 1) }] },
    { version: 1, facts: [{ ...FACT, givenAt: "not a date" }] },
    { version: 1, facts: [{ ...FACT, id: "" }] },
  ]) {
    assert.equal(parseVault(raw), null, JSON.stringify(raw)?.slice(0, 60));
  }
});

test("factKey ignores case and spacing but not the question", () => {
  const same = { text: "  cut ONBOARDING  from 14 days to 4 ", question: "what changed for   them?" };
  assert.equal(factKey(same), factKey(FACT));
  assert.notEqual(factKey({ ...FACT, question: "Who was it for?" }), factKey(FACT));
});

const NOW = "2026-12-06T10:00:00.000Z";

function idsFrom(prefix: string): () => string {
  let n = 0;
  return () => `${prefix}${++n}`;
}

function answer(id: string, ask: string, text: string): FixAnswer {
  return { id, quote: "we grew a lot", ask, answer: text };
}

const ANSWERS: FixAnswer[] = [
  answer("q1", "What changed for them?", "Cut onboarding from 14 days to 4"),
  answer("q2", "Who was it for?", "   "),
  answer("q3", "How many teams?", "  Three   teams in Pune "),
];

function vaultOf(facts: Fact[]): Vault {
  return { version: 1, facts };
}

test("factsFromAnswers keeps answered questions and skips empty ones (US1 #3)", () => {
  const facts = factsFromAnswers(ANSWERS, NOW, idsFrom("f"));
  assert.deepEqual(facts, [
    { id: "f1", text: "Cut onboarding from 14 days to 4", question: "What changed for them?", givenAt: NOW },
    { id: "f2", text: "Three   teams in Pune", question: "How many teams?", givenAt: NOW },
  ]);
});

test("addFacts adds new facts and reports the counts (research R7)", () => {
  const incoming = factsFromAnswers(ANSWERS, NOW, idsFrom("f"));
  const result = addFacts(emptyVault(), incoming, { limit: Infinity });
  assert.deepEqual(result, { vault: vaultOf(incoming), added: 2, duplicates: 0, notKept: 0 });
});

test("saving the same answers twice adds nothing the second time (US1 #4, FR-004)", () => {
  const first = addFacts(emptyVault(), factsFromAnswers(ANSWERS, NOW, idsFrom("a")), { limit: Infinity });
  const second = addFacts(first.vault, factsFromAnswers(ANSWERS, NOW, idsFrom("b")), { limit: Infinity });
  assert.deepEqual(second, { vault: first.vault, added: 0, duplicates: 2, notKept: 0 });
});

test("addFacts skips repeats inside one batch", () => {
  const repeat = { ...FACT, id: "a2", text: "  cut onboarding FROM 14 days to 4" };
  const result = addFacts(emptyVault(), [FACT, repeat], { limit: Infinity });
  assert.deepEqual(result, { vault: vaultOf([FACT]), added: 1, duplicates: 1, notKept: 0 });
});

test("addFacts adds in order up to the limit and counts the rest as not kept (FR-010)", () => {
  const existing = vaultOf([FACT]);
  const incoming: Fact[] = [
    { ...FACT, id: "n1", text: "One" },
    { ...FACT, id: "dup", text: FACT.text },
    { ...FACT, id: "n2", text: "Two" },
    { ...FACT, id: "n3", text: "Three" },
  ];
  const result = addFacts(existing, incoming, { limit: 2 });
  assert.deepEqual(result, {
    vault: vaultOf([FACT, incoming[0]]),
    added: 1,
    duplicates: 1,
    notKept: 2,
  });
});

function numbered(prefix: string, count: number): Fact[] {
  return Array.from({ length: count }, (_, i) => ({ ...FACT, id: `${prefix}${i}`, text: `${prefix} fact ${i}` }));
}

test("addFacts at the free limit: 8 + 3 keeps the first 2 in order, 1 not kept (US5 #1)", () => {
  const existing = vaultOf(numbered("old", 8));
  const incoming = numbered("new", 3);
  const result = addFacts(existing, incoming, { limit: VAULT_LIMITS.freeFacts });
  assert.deepEqual(result, {
    vault: vaultOf([...existing.facts, incoming[0], incoming[1]]),
    added: 2,
    duplicates: 0,
    notKept: 1,
  });
});

test("addFacts with a full free vault keeps nothing new, and duplicates are not counted as not kept", () => {
  const existing = vaultOf(numbered("old", VAULT_LIMITS.freeFacts));
  const incoming = [{ ...existing.facts[3], id: "again" }, ...numbered("new", 1)];
  const result = addFacts(existing, incoming, { limit: VAULT_LIMITS.freeFacts });
  assert.deepEqual(result, { vault: existing, added: 0, duplicates: 1, notKept: 1 });
});

test("freeAllowance gives the first 10 without Pro and all with Pro (FR-011, US5 #3)", () => {
  const twelve = numbered("f", 12);
  assert.deepEqual(freeAllowance(twelve, false), twelve.slice(0, VAULT_LIMITS.freeFacts));
  assert.deepEqual(freeAllowance(twelve, true), twelve);
  assert.deepEqual(freeAllowance(twelve.slice(0, 3), false), twelve.slice(0, 3));
});

test("addFacts with limit Infinity keeps everything", () => {
  const many: Fact[] = Array.from({ length: VAULT_LIMITS.freeFacts + 5 }, (_, i) => ({
    ...FACT,
    id: `m${i}`,
    text: `Fact number ${i}`,
  }));
  const result = addFacts(emptyVault(), many, { limit: Infinity });
  assert.equal(result.vault.facts.length, many.length);
  assert.equal(result.added, many.length);
  assert.equal(result.notKept, 0);
});

test("addFacts does not change the vault it is given", () => {
  const existing = vaultOf([FACT]);
  addFacts(existing, [{ ...FACT, id: "n1", text: "New" }], { limit: Infinity });
  assert.deepEqual(existing, vaultOf([FACT]));
});

// selectFacts / toRewriteFacts (US2, FR-006, SC-005)

const STOPWORDS = new Set(["the", "and", "for", "with", "our"]);

function fact(id: string, text: string, givenAt: string, question = "What happened?"): Fact {
  return { id, text, question, givenAt };
}

function day(n: number): string {
  return `2026-11-${String(n).padStart(2, "0")}T09:00:00.000Z`;
}

test("selectFacts picks the 12 facts sharing the most distinct words with the post", () => {
  const post = "Onboarding for fintech clients took weeks until we rebuilt the checklist.";
  const strong = [
    fact("s1", "Rebuilt onboarding checklist for a fintech client", day(1)),
    fact("s2", "Fintech onboarding went from weeks to days", day(2)),
    fact("s3", "Onboarding checklist cut to one page", day(3)),
  ];
  const weak = Array.from({ length: 9 }, (_, i) => fact(`w${i}`, `Onboarding note ${i}`, day(4 + i)));
  const none = [fact("n1", "Hiring a designer", day(20)), fact("n2", "Pricing page copy", day(21)), fact("n3", "Moved office", day(22))];
  const picked = selectFacts([...none, ...weak, ...strong], post, 12, STOPWORDS);
  assert.equal(picked.length, 12);
  assert.deepEqual(picked.slice(0, 3).map((f) => f.id), ["s1", "s2", "s3"]);
  assert.ok(picked.every((f) => !f.id.startsWith("n")), "zero-overlap facts lose to any overlap");
});

test("selectFacts counts a repeated post word once and matches the question too", () => {
  const post = "pricing pricing pricing and churn";
  const repeated = fact("r", "pricing", day(1));
  const viaQuestion = fact("q", "Down to 2%", day(1), "What happened to churn and pricing?");
  assert.deepEqual(selectFacts([repeated, viaQuestion], post, 12, STOPWORDS).map((f) => f.id), ["q", "r"]);
});

test("selectFacts breaks ties newest first, then by id, the same on every run", () => {
  const facts = [fact("b", "Moved office", day(5)), fact("a", "Hired twice", day(5)), fact("c", "Old note", day(1)), fact("d", "New note", day(9))];
  const first = selectFacts(facts, "nothing in common here", 12, STOPWORDS).map((f) => f.id);
  assert.deepEqual(first, ["d", "a", "b", "c"]);
  assert.deepEqual(selectFacts([...facts].reverse(), "nothing in common here", 12, STOPWORDS).map((f) => f.id), first);
});

test("selectFacts ignores stopwords and words under 3 characters", () => {
  const post = "the and we go to it";
  const facts = [fact("old", "the and we go to it", day(1)), fact("new", "unrelated", day(2))];
  assert.deepEqual(selectFacts(facts, post, 12, STOPWORDS).map((f) => f.id), ["new", "old"]);
});

test("selectFacts returns every fact when there are fewer than the limit", () => {
  const facts = [fact("x", "one", day(1)), fact("y", "two", day(2))];
  assert.equal(selectFacts(facts, "post", 12, STOPWORDS).length, 2);
});

test("toRewriteFacts sends only text and question", () => {
  assert.deepEqual(toRewriteFacts([FACT]), [{ text: FACT.text, question: FACT.question }]);
});

const OTHER: Fact = { id: "b2", text: "Saved them 6 hours a week", question: "What did it save?", givenAt: "2026-12-02T09:00:00.000Z" };

const EDITED_AT = "2026-12-20T08:00:00.000Z";

test("two stored facts under one id get their own ids, the same way every time", () => {
  const stored = { version: 1, facts: [FACT, { ...OTHER, id: FACT.id }, { ...OTHER, id: `${FACT.id}-2` }] };
  const vault = parseVault(stored);
  assert.deepEqual(vault?.facts.map((fact) => fact.id), [FACT.id, `${FACT.id}-2`, `${FACT.id}-2-2`]);
  assert.deepEqual(parseVault(stored), vault);
  assert.deepEqual(parseVault(vault), vault);
});

test("the time of an edit is kept, and a damaged one is dropped without losing the fact", () => {
  const edited = { ...FACT, editedAt: EDITED_AT };
  assert.deepEqual(parseVault({ version: 1, facts: [edited] })?.facts, [edited]);
  assert.deepEqual(parseVault({ version: 1, facts: [{ ...FACT, editedAt: "soon" }] })?.facts, [FACT]);
});

test("editFact trims the new text and keeps the question and date (US3 #1)", () => {
  const vault = vaultOf([FACT, OTHER]);
  const result = editFact(vault, "a1", "  Cut onboarding from 14 days to 3  ", EDITED_AT);
  assert.ok("vault" in result);
  assert.deepEqual(result.vault.facts, [{ ...FACT, text: "Cut onboarding from 14 days to 3", editedAt: EDITED_AT }, OTHER]);
  assert.deepEqual(vault.facts, [FACT, OTHER], "the vault it is given is unchanged");
});

test("an edit on a device whose clock runs behind still counts as the later one", () => {
  const ahead = { ...FACT, editedAt: "2026-12-20T09:00:00.000Z" };
  const result = editFact(vaultOf([ahead]), "a1", "Newer text", EDITED_AT);
  assert.ok("vault" in result);
  assert.equal(result.vault.facts[0]?.editedAt, "2026-12-20T09:00:00.001Z");
});

test("editFact refuses blank text and keeps the old fact (US3 #3)", () => {
  assert.deepEqual(editFact(vaultOf([FACT]), "a1", "   ", EDITED_AT), { problem: "empty" });
});

test("editFact refuses text over the limit and unknown ids", () => {
  assert.deepEqual(editFact(vaultOf([FACT]), "a1", "x".repeat(VAULT_LIMITS.textMax + 1), EDITED_AT), { problem: "tooLong" });
  const atLimit = editFact(vaultOf([FACT]), "a1", "x".repeat(VAULT_LIMITS.textMax), EDITED_AT);
  assert.ok("vault" in atLimit);
  assert.deepEqual(editFact(vaultOf([FACT]), "zz", "new", EDITED_AT), { problem: "missing" });
});

test("editFact allows an edit that matches another fact (plan conflict note 3)", () => {
  const twin: Fact = { ...OTHER, id: "c3", question: FACT.question };
  const result = editFact(vaultOf([FACT, twin]), "c3", FACT.text, EDITED_AT);
  assert.ok("vault" in result);
  assert.equal(result.vault.facts.length, 2);
});

test("deleteFact removes exactly one fact (US3 #2)", () => {
  const vault = vaultOf([FACT, OTHER]);
  assert.deepEqual(deleteFact(vault, "a1").facts, [OTHER]);
  assert.deepEqual(deleteFact(vault, "zz").facts, [FACT, OTHER]);
  assert.deepEqual(vault.facts, [FACT, OTHER], "the vault it is given is unchanged");
});

const EXPORTED_AT = "2026-12-06T10:15:00.000Z";

function fileWith(overrides: Record<string, unknown>): string {
  return JSON.stringify({ app: "plainspoke", kind: "fact-vault", version: 1, exportedAt: EXPORTED_AT, facts: [FACT], ...overrides });
}

test("buildVaultFile writes the contract header, pretty-printed (contracts/vault-file.md)", () => {
  const text = buildVaultFile(vaultOf([FACT]), EXPORTED_AT);
  assert.deepEqual(JSON.parse(text), { app: "plainspoke", kind: "fact-vault", version: 1, exportedAt: EXPORTED_AT, facts: [FACT] });
  assert.equal(text, JSON.stringify(JSON.parse(text), null, 2), "2-space indents");
});

test("an exported file reads back with every fact's text, question and date (SC-004)", () => {
  const result = parseVaultFile(buildVaultFile(vaultOf([FACT, OTHER]), EXPORTED_AT));
  assert.ok("facts" in result);
  assert.deepEqual(result.facts, [FACT, OTHER].map(({ text, question, givenAt }) => ({ text, question, givenAt })));
});

test("parseVaultFile trims fields, ignores ids and accepts an empty list", () => {
  const result = parseVaultFile(fileWith({ facts: [{ text: "  Saved 6 hours  ", question: " What? ", givenAt: EXPORTED_AT }] }));
  assert.deepEqual(result, { facts: [{ text: "Saved 6 hours", question: "What?", givenAt: EXPORTED_AT }] });
  assert.deepEqual(parseVaultFile(fileWith({ facts: [] })), { facts: [] });
});

test("parseVaultFile refuses anything that is not a valid vault export (US4 #3, ADR-007)", () => {
  const bad: Array<[string, string]> = [
    ["invalid JSON", "{ not json"],
    ["not an object", "[1, 2]"],
    ["wrong app", fileWith({ app: "other" })],
    ["wrong kind", fileWith({ kind: "voice" })],
    ["wrong version", fileWith({ version: 2 })],
    ["facts not an array", fileWith({ facts: {} })],
    ["empty text", fileWith({ facts: [{ ...FACT, text: "  " }] })],
    ["text over the limit", fileWith({ facts: [{ ...FACT, text: "x".repeat(VAULT_LIMITS.textMax + 1) }] })],
    ["bad givenAt", fileWith({ facts: [{ ...FACT, givenAt: "yesterday" }] })],
    ["fact not an object", fileWith({ facts: ["just text"] })],
  ];
  for (const [label, text] of bad) assert.deepEqual(parseVaultFile(text), { problem: "unreadable" }, label);
});

test("exportFileName uses the local date", () => {
  assert.equal(exportFileName(new Date(2026, 11, 6, 23, 30)), "plainspoke-facts-2026-12-06.json");
  assert.equal(exportFileName(new Date(2027, 0, 9, 0, 5)), "plainspoke-facts-2027-01-09.json");
});

test("a client's export carries their name, safe for a file name (spec 033)", () => {
  const day = new Date(2026, 11, 18, 10, 0);
  assert.equal(exportFileName(day, "Asha Rao"), "plainspoke-facts-asha-rao-2026-12-18.json");
  assert.equal(exportFileName(day, "../José/..\\x"), "plainspoke-facts-jose-x-2026-12-18.json");
  assert.equal(exportFileName(day, "  "), "plainspoke-facts-2026-12-18.json");
});

test("answersToKeep counts the answers not saved yet, so one old match doesn't hide the rest", () => {
  const answers = [
    { ask: "What broke?", answer: "The invoice job." },
    { ask: "What did you do?", answer: "Split it in two." },
    { ask: "What changed?", answer: " " },
  ];
  const { facts } = addFacts(emptyVault(), factsFromAnswers(answers, NOW, idsFrom("k")), { limit: Infinity }).vault;
  assert.deepEqual([answersToKeep([], answers), answersToKeep(facts.slice(0, 1), answers), answersToKeep(facts, answers)], [2, 1, 0]);
});

test("factsOfAnswers finds only this post's facts, and not one edited since", () => {
  const { vault } = addFacts(emptyVault(), factsFromAnswers(ANSWERS, NOW, idsFrom("f")), { limit: Infinity });
  const other = { id: "x", text: "From another post", question: "What else?", givenAt: NOW };
  const mine = factsOfAnswers([other, ...vault.facts], ANSWERS);
  assert.deepEqual(mine, vault.facts);
  assert.ok(mine.length > 0);
  assert.deepEqual(factsOfAnswers([{ ...mine[0]!, text: "Reworded since" }], ANSWERS), []);
  // A skipped question matches nothing.
  assert.deepEqual(factsOfAnswers([other], [{ ask: "What else?", answer: "" }]), []);
});
