import { z } from "zod";
import type { SentenceAttribution } from "@/lib/sources/attribute";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import type { ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { VOICE_LIMITS } from "@/lib/voice/fingerprint";
import { VAULT_LIMITS } from "@/lib/vault/vault";

export const FIX_ANSWER_MAX = 400;

const postField = z
  .string()
  .trim()
  .min(ROAST_LIMITS.postMin, "Paste a whole post, at least a couple of sentences.")
  .max(ROAST_LIMITS.postMax, "Keep it under 3,000 characters.");

export interface FixQuestion {
  id: string;
  /** Exact phrase from the post the question is about. */
  quote: string;
  ask: string;
}

export const fixQuestionsRequestSchema = z.object({ post: postField });

export const fixAnswerSchema = z.object({
  id: z.string().trim().min(1).max(8),
  quote: z.string().trim().min(1).max(200),
  ask: z.string().trim().min(1).max(300),
  answer: z.string().trim().max(FIX_ANSWER_MAX, "Keep each answer under 400 characters."),
});

const statEntry = z.string().trim().min(1).max(VOICE_LIMITS.statEntryMax);
const statList = (max: number) => z.array(statEntry).max(max);

/** A saved voice profile as one request carries it (spec 05 §6.1). Every field is bounded. */
export const rewriteVoiceSchema = z.object({
  exemplars: z
    .array(z.string().trim().min(VOICE_LIMITS.postMin).max(VOICE_LIMITS.postMax))
    .min(1)
    .max(VOICE_LIMITS.promptExemplars),
  stats: z.object({
    avgSentenceWords: z.number().min(0).max(200),
    sentenceCv: z.number().min(0).max(10),
    shortLineRatio: z.number().min(0).max(1),
    openers: statList(VOICE_LIMITS.openers),
    signatureWords: statList(VOICE_LIMITS.signatureWords),
    avoidWords: statList(20),
    usesEmDash: z.boolean(),
  }),
});

/** A saved fact as one rewrite request carries it (spec 001, data-model.md `RewriteFact`). */
export const rewriteFactSchema = z.object({
  text: z.string().trim().min(1).max(VAULT_LIMITS.textMax),
  question: z.string().trim().min(1).max(VAULT_LIMITS.questionMax),
});

const rewriteRequestFields = z.object({
  post: postField,
  answers: z.array(fixAnswerSchema).max(3),
  accessCode: z.string().trim().max(64).optional(),
  voice: rewriteVoiceSchema.optional(),
  facts: z.array(rewriteFactSchema).max(VAULT_LIMITS.perRequest, "Too many saved facts in one rewrite.").optional(),
  /** The post is a transcript the visitor corrected (spec 006 ADR-003). */
  spoken: z.boolean().optional(),
});

/** Someone who talked has already told us what happened, so only a typed post needs an answer (spec 006 ADR-009). */
export const fixRewriteRequestSchema = rewriteRequestFields.refine(
  ({ answers, spoken }) => spoken === true || answers.some((item) => item.answer.length > 0),
  { message: "Answer at least one question, even in a few words.", path: ["answers"] },
);

export type FixAnswer = z.infer<typeof fixAnswerSchema>;
export type FixRewriteRequest = z.infer<typeof fixRewriteRequestSchema>;

export interface FixQuestionsResponse {
  questions: FixQuestion[];
  source: "ai" | "fallback";
}

export interface FixRewriteResponse {
  post: string;
  /** Null for a spoken post, and when the score can't read the language (see rewriteScores). */
  before: number | null;
  after: number | null;
  /** Numbers, then names, in the rewrite that the user never gave. Shown as "check these". */
  unsupported: string[];
  /** Where each sentence of `post` came from, in order (spec 003). */
  sentences: SentenceAttribution[];
  /** Every name in `post`, sourced or not, first appearance first (spec 003 FR-007). */
  names: string[];
  remaining: number;
  /** X and Threads versions, for paid codes only. */
  versions: ChannelVersion[];
  /** Channels whose versions need Pro; the UI shows them locked. */
  locked: ExtraChannel[];
  /** True when the rewrite used the author's voice profile. */
  voiced: boolean;
  /** The author's own generic score from their exemplars; null without a voice profile. */
  baseline: number | null;
  promptVersion: string;
}

/** Why an access code was refused. */
export type CodeProblem = "expired" | "unknown" | "used_up";

export type FixErrorResponse =
  | { error: "validation"; message: string }
  | { error: "code"; reason: CodeProblem; message: string }
  | { error: "quota"; message: string; remaining: 0 }
  | { error: "unavailable"; message: string };
