/**
 * Slop Score bands: display copy and colour per score range. Pure, no imports, so node:test can run it.
 */

export type BandKey = "slop" | "generic" | "mixed" | "human";

export interface ScoreBand {
  key: BandKey;
  title: string;
  emoji: string;
  color: string;
}

/** Checked from the top; `min` is an inclusive lower bound. */
const BANDS: readonly (ScoreBand & { min: number })[] = [
  { min: 70, key: "slop", title: "Certified slop", emoji: "🧽", color: "#E5484D" },
  { min: 45, key: "generic", title: "Smells like a template", emoji: "🫠", color: "#F76B15" },
  { min: 20, key: "mixed", title: "Mostly you, a bit of filler", emoji: "🤏", color: "#FFB224" },
  { min: 0, key: "human", title: "Suspiciously human", emoji: "🧠", color: "#30A46C" },
];

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/** Maps a 0–100 slop score to its band. Out-of-range input is clamped. */
export function scoreBand(score: number): ScoreBand {
  const clamped = clampScore(score);
  const band = BANDS.find((b) => clamped >= b.min) ?? BANDS[BANDS.length - 1]!;
  return { key: band.key, title: band.title, emoji: band.emoji, color: band.color };
}
