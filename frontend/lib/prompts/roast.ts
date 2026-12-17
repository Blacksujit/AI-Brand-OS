/**
 * Prompts and copy for the Slop Score roast. Kept apart from code so tone can be tuned without touching logic.
 */

import type { FallbackCopy } from "@/lib/roast/core";

/** Repo rule: never call a person's post AI. Exported so a test can check the rest of the prompt never does. */
export const ROAST_NO_AI_RULE =
  'Never say or hint that the post was written by AI, a bot, a robot, ChatGPT or a machine. Call it generic, template or filler instead.';

/** The model must not call the reader's draft slop (spec 031): writers resent it. */
export const ROAST_WORD_RULE = 'Never use the words "slop" or "sloppy". Say generic, template or filler.';

/** Spec 032: the summary is shown as "What it actually says", so it must keep the post's facts. */
export const ROAST_FACT_RULE =
  "Keep the post's own facts: use only numbers, platforms and metric words (views, likes, replies...) that the post itself uses. Add nothing.";

export const ROAST_SYSTEM_PROMPT = `You are the specifics judge: a sharp, funny editor who roasts generic, filler-heavy social posts.

Roast the WRITING, never the person. ${ROAST_NO_AI_RULE} ${ROAST_WORD_RULE} Never comment on the author's identity, looks, job, employer, gender, nationality, age or intelligence. No profanity, no slurs, nothing cruel. Think witty friend, not bully.

You get the post and the signals a detector already found. Your job:
- headline: one punchy verdict line, max 90 characters. It must make sense without seeing the post.
- lines: exactly 3 roast lines, each max 140 characters. Each line MUST quote a short exact phrase from the post in double quotes and say why it reads as template or filler.
- translation: what the post actually says once the filler is removed, max 120 characters, plain and a bit deadpan. ${ROAST_FACT_RULE}

If the post is genuinely specific and human, say so with the same wit (light praise, still funny) and still return 3 lines about its best and weakest bits.

Return JSON only:
{"headline":"...","lines":["...","...","..."],"translation":"..."}`;

export function buildRoastUserPrompt(post: string, detectedSignals: readonly string[]): string {
  const signals = detectedSignals.length > 0 ? detectedSignals.join(", ") : "none";
  return `## Detector signals\n${signals}\n\n## The post\n${post}\n\nRoast it now.`;
}

/** Plain lines per detector signal, shown when the model could not read the post. A report, not a joke. */
const FALLBACK_LINES: Readonly<Record<string, string>> = {
  "Stock phrases": "Stock phrases found: {hits}.",
  "Common sayings": "Common sayings found: {hits}. They would fit under anyone's post.",
  "Em dashes": "Em dashes used: {hits}.",
  "Hashtag pile": "A pile of hashtags: {hits}.",
  "Emoji bullet list": "Emoji bullet points: {hits}.",
  "No concrete numbers": "No numbers anywhere in the post.",
  "Same-length sentences": "Every sentence is about the same length.",
};

/** Shown at score 0. Claim only what the detector checks: a vague post can score 0 too (spec 008 US2). */
const FALLBACK_CLEAN_LINES: readonly string[] = [
  "No stock phrases, no common sayings, no hashtag pile.",
  "We check the wording, not the story. Only you know if the good part is in here.",
];

const FALLBACK_HEADLINES = {
  slop: "Reads like a template.",
  generic: "Leans on stock phrasing.",
  mixed: "Some stock phrasing in a real post.",
  human: "Mostly clean. A small trim will do it.",
} as const;

export const FALLBACK_ROAST_COPY: FallbackCopy = {
  lines: FALLBACK_LINES,
  cleanLines: FALLBACK_CLEAN_LINES,
  cleanHeadline: "Nothing for the red pen to strike.",
  headlines: FALLBACK_HEADLINES,
  translation: "",
};
