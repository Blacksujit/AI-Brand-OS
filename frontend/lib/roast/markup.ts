/**
 * Splits a post into plain and "slop" segments so the UI can mark the flagged phrases in red.
 * Pure: the only value import is the scorer's phrase pattern, so a counted phrase is always marked.
 */
import { phraseSource, type GenericnessSignal } from "@/lib/voice/genericness";

export interface MarkupSegment {
  text: string;
  marked: boolean;
}

const EM_DASH = "—";
const EM_DASH_LABEL = "Em dashes";
/** Signals whose hits are counts ("3×", "4 lines"), never text found in the post. */
const COUNT_ONLY_LABELS: ReadonlySet<string> = new Set(["Emoji bullet list"]);

const WORD_CHAR = /\w/;

function phrasePattern(phrase: string): string {
  const start = WORD_CHAR.test(phrase.charAt(0)) ? "\\b" : "";
  const end = WORD_CHAR.test(phrase.charAt(phrase.length - 1)) ? "\\b" : "";
  return `${start}${phraseSource(phrase)}${end}`;
}

/** The phrases worth marking in the post text, derived from the score's signals. */
export function markablePhrases(signals: readonly GenericnessSignal[]): string[] {
  const phrases: string[] = [];
  for (const signal of signals) {
    if (signal.label === EM_DASH_LABEL) phrases.push(EM_DASH);
    else if (!COUNT_ONLY_LABELS.has(signal.label)) phrases.push(...signal.hits);
  }
  return phrases;
}

/** Hashtags are often fine on a good post, so a quick check leaves them unmarked. */
export function withoutHashtags(phrases: readonly string[]): string[] {
  return phrases.filter((phrase) => !phrase.startsWith("#"));
}

/** Case-insensitive; overlapping matches merge into one marked segment. */
export function markupSegments(text: string, phrases: readonly string[]): MarkupSegment[] {
  if (!text) return [];
  const ranges: [number, number][] = [];
  for (const phrase of phrases) {
    if (!phrase) continue;
    for (const match of text.matchAll(new RegExp(phrasePattern(phrase), "gi"))) {
      const start = match.index ?? 0;
      ranges.push([start, start + match[0].length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const segments: MarkupSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), marked: false });
    segments.push({ text: text.slice(start, end), marked: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), marked: false });
  return segments;
}
