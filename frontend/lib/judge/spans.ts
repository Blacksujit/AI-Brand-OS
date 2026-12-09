/** Pure span handling for the judge. No imports, so node:test can run it directly. */

export interface JudgeSpan {
  text: string;
  reason: string;
}

export const MAX_SPANS = 8;
export const MAX_REASON_CHARS = 100;

/**
 * Keeps only the spans that appear in the post exactly as written. The model can't show the user words the
 * user never wrote (spec 015 FR-002). Duplicates and spans nested inside a kept span are dropped.
 */
export function verifySpans(post: string, spans: readonly JudgeSpan[]): JudgeSpan[] {
  const kept: JudgeSpan[] = [];
  for (const span of spans) {
    const text = span.text;
    if (!text.trim() || !post.includes(text)) continue;
    if (kept.some((other) => other.text.includes(text))) continue;
    const without = kept.filter((other) => !text.includes(other.text));
    kept.length = 0;
    kept.push(...without, { text, reason: span.reason.trim().slice(0, MAX_REASON_CHARS) });
  }
  return kept.slice(0, MAX_SPANS);
}
