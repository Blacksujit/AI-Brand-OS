/**
 * Spec 032: the roast's one-line summary ("What it actually says") must not change the post's facts.
 * A summary with a number, platform or metric word the post never used is dropped; the card then shows no summary.
 */

import { numberKey, numbersIn } from "@/lib/sources/text";
import { FACT_WORD_GROUPS, NUMBER_WORDS } from "@/lib/roast/factWords";
import type { Roast } from "@/lib/roast/schema";

const WORD = /[a-z]+/g;

function words(text: string): string[] {
  return text.toLowerCase().match(WORD) ?? [];
}

/** Every number value in the text: digits as written, and number words ("six", "4 lakh" counts 4 and 400000). */
function numberValues(text: string): Set<string> {
  const values = new Set(numbersIn(text).map(numberKey));
  const tokens = text.toLowerCase().match(/\d[\d,]*(?:\.\d+)?|[a-z]+/g) ?? [];
  tokens.forEach((token, i) => {
    const value = NUMBER_WORDS[token];
    if (value === undefined) return;
    values.add(String(value));
    const previous = Number(numberKey(tokens[i - 1] ?? ""));
    if (value >= 100 && Number.isFinite(previous) && previous > 0) values.add(String(previous * value));
  });
  return values;
}

function factGroups(text: string): Set<number> {
  const present = new Set(words(text));
  const groups = new Set<number>();
  FACT_WORD_GROUPS.forEach((group, i) => {
    if (group.some((w) => present.has(w))) groups.add(i);
  });
  // A lone "X" names the platform only when written as a capital letter.
  if (/\bX\b/.test(text)) groups.add(-1);
  return groups;
}

/** True when the summary uses only numbers and platform/metric words that the post itself uses. */
export function keepsPostFacts(summary: string, post: string): boolean {
  const postNumbers = numberValues(post);
  for (const value of numberValues(summary)) if (!postNumbers.has(value)) return false;
  const postGroups = factGroups(post);
  for (const group of factGroups(summary)) if (!postGroups.has(group)) return false;
  return true;
}

/** The roast with its summary removed when the summary changes a fact. */
export function withFaithfulSummary(roast: Roast, post: string): Roast {
  return keepsPostFacts(roast.translation, post) ? roast : { ...roast, translation: "" };
}
