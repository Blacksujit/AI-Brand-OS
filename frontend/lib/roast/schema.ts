import { z } from "@/lib/validation/zod";
import type { GenericnessSignal } from "@/lib/voice/genericness";
import type { BandKey } from "@/lib/roast/band";

export const ROAST_LIMITS = {
  postMin: 40,
  postMax: 3000,
  headlineMax: 90,
  lineMax: 160,
  translationMax: 140,
} as const;

/** Said by the server, and by /home before it sends anything. */
export const POST_TOO_SHORT = "Paste a whole post, at least a couple of sentences.";

export const POST_TOO_LONG = "That's an essay. Keep it under 3,000 characters.";

export const roastRequestSchema = z.object({
  post: z
    .string()
    .trim()
    .min(ROAST_LIMITS.postMin, POST_TOO_SHORT)
    .max(ROAST_LIMITS.postMax, POST_TOO_LONG),
});

export type RoastRequest = z.infer<typeof roastRequestSchema>;

export const roastLlmSchema = z.object({
  headline: z.string().trim().min(1),
  lines: z.array(z.string().trim().min(1)).min(1).max(5),
  translation: z.string().trim().min(1),
});

export interface Roast {
  headline: string;
  lines: string[];
  translation: string;
}

/** A post the score can read: today's body plus `scored: true`. */
export interface ScoredRoastResponse {
  scored: true;
  score: number;
  band: BandKey;
  signals: GenericnessSignal[];
  roast: Roast;
  /** `rules-only`: the model could not read it, so `roast` is the plain list of what the rules found. */
  source: "ai" | "rules-only";
  /** True when asking again may work (the model was busy or slow); false when the model was not asked. */
  retryable: boolean;
  share: { token: string | null };
  /** Phrases the model would strike, each found verbatim in the post. Empty when the model did not read it. */
  judgeSpans: { text: string; reason: string }[];
}

/** A post the English-only score can't read (spec 002 US4): no score, band, signals, roast or share. */
export interface UnscoredRoastResponse {
  scored: false;
  reason: "not-english";
  message: string;
}

/** A union on `scored`, so a client can't read a score that isn't there. */
export type RoastResponse = ScoredRoastResponse | UnscoredRoastResponse;

export interface RoastErrorResponse {
  error: "validation";
  message: string;
}
