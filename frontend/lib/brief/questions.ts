/**
 * Which three questions a brief asks, and whether the answers hold enough to write from (spec 004 FR-001, FR-002).
 * Pure: the question bank and the saved facts are passed in. No model call.
 */
import type { Fact } from "@/lib/vault/vault";

/** Asked in this order: what happened, the detail that proves it, what the author makes of it. */
export const BRIEF_KINDS = ["story", "proof", "lesson"] as const;
export type BriefKind = (typeof BRIEF_KINDS)[number];

export interface BriefQuestion {
  id: string;
  kind: BriefKind;
  ask: string;
}

// Below this a post is either a caption or padding: a 17-word run came back as two bare lines (spec 004 T009).
export const BRIEF_LIMITS = { minWords: 25 } as const;

/** When each question was last answered, from the question text every saved fact keeps. */
function lastAnswered(facts: readonly Fact[]): Map<string, number> {
  const times = new Map<string, number>();
  for (const { question, givenAt } of facts) {
    const key = question.trim();
    times.set(key, Math.max(times.get(key) ?? -Infinity, Date.parse(givenAt)));
  }
  return times;
}

/** One question per kind: the first with no saved answer, else the one answered longest ago (US3 #1). */
export function pickBriefQuestions(bank: readonly BriefQuestion[], facts: readonly Fact[]): BriefQuestion[] {
  const answeredAt = lastAnswered(facts);
  const age = (q: BriefQuestion): number => answeredAt.get(q.ask) ?? -Infinity;
  return BRIEF_KINDS.flatMap((kind) => {
    const [first, ...rest] = bank.filter((q) => q.kind === kind);
    return first ? [rest.reduce((oldest, q) => (age(q) < age(oldest) ? q : oldest), first)] : [];
  });
}

const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });

/** Words in any script, including ones written without spaces. */
export function wordCount(text: string): number {
  let count = 0;
  for (const segment of segmenter.segment(text)) if (segment.isWordLike) count++;
  return count;
}

/** How many more words the answers need together; 0 when there is enough to write from. */
export function wordsMissing(answers: readonly string[], minWords: number = BRIEF_LIMITS.minWords): number {
  return Math.max(0, minWords - answers.reduce((sum, answer) => sum + wordCount(answer), 0));
}
