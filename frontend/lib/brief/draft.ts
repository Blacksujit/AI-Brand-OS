/**
 * Answers typed on /brief but not yet turned into a post, so a reload or a look at /pricing doesn't lose them.
 * Pure: the caller keeps the value in sessionStorage (this tab only) through JsonStore.
 */
import { FIX_ANSWER_MAX } from "@/lib/fix/schema";
import { BRIEF_KINDS, type BriefQuestion } from "@/lib/brief/questions";

/** sessionStorage key for this tab's brief answers; each person has their own copy (spec 033). */
export const BRIEF_DRAFT_STORAGE_KEY = "plainspoke-brief-draft";

export interface BriefDraft {
  /** The questions on screen, in order: rotation must not swap them under the answers. */
  questionIds: string[];
  answers: Record<string, string>;
}

/** The draft worth keeping, or null when every answer is blank. */
export function toBriefDraft(questions: readonly BriefQuestion[], answers: Readonly<Record<string, string>>): BriefDraft | null {
  const kept = questions.map(({ id }) => [id, answers[id] ?? ""] as const).filter(([, answer]) => answer.trim() !== "");
  return kept.length > 0 ? { questionIds: questions.map((q) => q.id), answers: Object.fromEntries(kept) } : null;
}

/** Reads a stored draft. Null when it's damaged or no longer fits the bank: one known question per kind, in order. */
export function parseBriefDraft(raw: unknown, bank: readonly BriefQuestion[]): BriefDraft | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { questionIds, answers } = raw as Partial<Record<keyof BriefDraft, unknown>>;
  if (!Array.isArray(questionIds) || typeof answers !== "object" || answers === null) return null;
  const questions = questionIds.flatMap((id) => bank.find((q) => q.id === id) ?? []);
  if (questionIds.length !== BRIEF_KINDS.length || !BRIEF_KINDS.every((kind, i) => questions[i]?.kind === kind)) return null;
  const typed = Object.entries(answers).filter((entry): entry is [string, string] => typeof entry[1] === "string");
  return toBriefDraft(questions, Object.fromEntries(typed.map(([id, answer]) => [id, answer.slice(0, FIX_ANSWER_MAX)])));
}
