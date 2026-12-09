/** Folds the judge's read into the rule report. Pure, no imports, so node:test can run it directly. */

import type { JudgeLabel, JudgeResult } from "./judge.ts";

/** The score range of each label, with the same cut points as the score bands (20 and 45). */
const LABEL_RANGE: Record<JudgeLabel, readonly [number, number]> = {
  specific: [0, 19],
  mixed: [20, 44],
  generic: [45, 100],
};

/**
 * The shown score follows the label, because the label is what the eval measured (spec 015). The model's own
 * number only places the score inside that label's range, so the number can never contradict the verdict.
 */
export function judgedScore(read: Pick<JudgeResult, "label" | "score">): number {
  const [low, high] = LABEL_RANGE[read.label];
  return Math.max(low, Math.min(high, read.score));
}

/** Phrases to strike: the rules' own, then the judge's, with a judge span dropped when a rule phrase already holds it. */
export function mergePhrases(rulePhrases: readonly string[], judgeSpans: readonly { text: string }[]): string[] {
  const merged = [...rulePhrases];
  for (const { text } of judgeSpans) {
    const lower = text.toLowerCase();
    if (!merged.some((phrase) => phrase.toLowerCase().includes(lower))) merged.push(text);
  }
  return merged;
}
