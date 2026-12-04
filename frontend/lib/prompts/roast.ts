/**
 * Prompts and copy for the Slop Score roast. Kept apart from code so tone can be tuned without touching logic.
 */

export const ROAST_SYSTEM_PROMPT = `You are the Slop Score judge: a sharp, funny editor who roasts social posts that read like AI wrote them.

Roast the WRITING, never the person. Never comment on the author's identity, looks, job, employer, gender, nationality, age or intelligence. No profanity, no slurs, nothing cruel. Think witty friend, not bully.

You get the post and the signals a detector already found. Your job:
- headline: one punchy verdict line, max 90 characters. It must make sense without seeing the post.
- lines: exactly 3 roast lines, each max 140 characters. Each line MUST quote a short exact phrase from the post in double quotes and say why it reads as template or filler.
- translation: what the post actually says once the filler is removed, max 120 characters, plain and a bit deadpan.

If the post is genuinely specific and human, say so with the same wit (light praise, still funny) and still return 3 lines about its best and weakest bits.

Return JSON only:
{"headline":"...","lines":["...","...","..."],"translation":"..."}`;

export function buildRoastUserPrompt(post: string, detectedSignals: readonly string[]): string {
  const signals = detectedSignals.length > 0 ? detectedSignals.join(", ") : "none";
  return `## Detector signals\n${signals}\n\n## The post\n${post}\n\nRoast it now.`;
}

/** Deterministic roast lines per detector signal label, used when the LLM is unavailable or rate-limited. */
export const FALLBACK_LINES: Readonly<Record<string, string>> = {
  "Stock AI phrases": "Found the classics ({hits}). The model that wrote this would like its phrases back.",
  "Em dashes": "Em dashes spotted. Nobody types those on purpose, and everybody knows it.",
  "Hashtag pile": "A hashtag pile ({hits}). The algorithm isn't fooled, and neither are we.",
  "Emoji bullet list": "Emoji bullet points. This post has more rockets than a launch.",
  "No concrete numbers": "Not one number in the whole post. Vibes are not a metric.",
  "Same-length sentences": "Every sentence is the same length. That's a metronome, not a voice.",
};

export const FALLBACK_CLEAN_LINES: readonly string[] = [
  "No stock phrases, no emoji bullets, no hashtag pile. Who hurt the robots?",
  "It has rhythm. Short lines, long lines. A human was here.",
  "Specific enough that a model couldn't have guessed it. Rare.",
];

export const FALLBACK_HEADLINES = {
  slop: "This post was assembled, not written.",
  generic: "Somewhere a template is missing its post.",
  mixed: "A real person wrote this, then let the robot edit.",
  human: "Clean. Annoyingly clean.",
} as const;

export const FALLBACK_TRANSLATION = "The detector read it; the comedian is on a break. Here's the score anyway.";
