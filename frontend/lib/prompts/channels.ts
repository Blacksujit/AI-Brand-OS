/**
 * Prompt text for per-channel versions of a rewrite. Kept apart from code so tone can be tuned
 * without touching logic. Spec: docs/mvp/04_PREMIUM_SPEC.md F1.
 */
import type { Channel } from "@/lib/channels/limits";

/** Extra channels only; the main "post" is always the LinkedIn version. */
export type ExtraChannel = Exclude<Channel, "linkedin">;

/** Versions a paid code unlocks (spec 04 F1, F2). */
export const PRO_CHANNELS: readonly ExtraChannel[] = ["x", "threads"];

const CHANNEL_INSTRUCTIONS: Readonly<Record<ExtraChannel, string>> = {
  x: `"x": an array of 1 to 5 posts for X. Each post at most 270 characters (a link counts as 23). Prefer ONE post; use a short thread only when the facts need it. The first post must stand alone and carry the most concrete detail. No hashtags, no "🧵", no "1/" numbering.`,
  threads: `"threads": one post for Threads, at most 480 characters. Conversational, the single most concrete detail plus why it matters. No hashtags.`,
};

/** The JSON shape the rewrite must return, plus the rules for each extra channel. */
export function buildRewriteOutputSpec(channels: readonly ExtraChannel[]): string {
  if (channels.length === 0) return `Return JSON only:\n{"post":"..."}`;
  const rules = channels.map((c) => `- ${CHANNEL_INSTRUCTIONS[c]}`).join("\n");
  const shape = channels.map((c) => (c === "x" ? `"x":["..."]` : `"${c}":"..."`)).join(",");
  return `Also write the same post for other channels. Same facts, same voice, same no-invention rule; shorter, not a summary of the summary.
${rules}

Return JSON only:
{"post":"...",${shape}}`;
}
