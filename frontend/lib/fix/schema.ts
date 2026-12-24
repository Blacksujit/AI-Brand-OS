import { z } from "@/lib/validation/zod";
import type { SentenceAttribution } from "@/lib/sources/attribute";
import { POST_TOO_SHORT, ROAST_LIMITS } from "@/lib/roast/schema";
import type { ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { VOICE_LIMITS } from "@/lib/voice/fingerprint";
import { VAULT_LIMITS } from "@/lib/vault/vault";
import { START_IDS, START_QUESTIONS } from "@/lib/prompts/start";

export const FIX_ANSWER_MAX = 400;

const postField = z
  .string()
  .trim()
  .min(ROAST_LIMITS.postMin, POST_TOO_SHORT)
  .max(ROAST_LIMITS.postMax, "Keep it under 3,000 characters.");

export interface FixQuestion {
  id: string;
  /** Exact phrase from the post the question is about; "" when there is no draft. */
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

/** Sent with every request for a post, whatever it starts from. */
const writerFields = {
  accessCode: z.string().trim().max(64).optional(),
  voice: rewriteVoiceSchema.optional(),
  facts: z.array(rewriteFactSchema).max(VAULT_LIMITS.perRequest, "Too many saved facts in one rewrite.").optional(),
};

export const fixRewriteRequestSchema = z.object({
  post: postField,
  answers: z
    .array(fixAnswerSchema)
    .max(3)
    .refine((answers) => answers.some((a) => a.answer.length > 0), "Answer at least one question, even in a few words."),
  ...writerFields,
});

/** A post from a start card: no draft, only answers. The question texts stay on the server (spec 039). */
export const fixStartRequestSchema = z
  .object({
    start: z.enum(START_IDS),
    answers: z.array(fixAnswerSchema.pick({ id: true, answer: true }).extend({ id: z.string().trim().min(1).max(16) })).max(3),
    ...writerFields,
  })
  .refine(
    ({ start, answers }) => {
      const ids = answers.map(({ id }) => id);
      return new Set(ids).size === ids.length && ids.every((id) => START_QUESTIONS[start].some((question) => question.id === id));
    },
    "These answers don't match the questions. Reload the page and try again.",
  );

/** The code travels in the body, never the URL, so it stays out of logs and history. */
export const fixAllowanceRequestSchema = z.object({
  accessCode: z.string().trim().max(64).optional(),
});

/** What is left to use, read without taking a use (spec 036 S1). */
export type FixAllowanceResponse =
  | { plan: "free"; remaining: number; limit: number }
  | { plan: "pro"; remaining: number; limit: number; expiresOn: string | null }
  | { plan: "expired" };

export type FixAnswer = z.infer<typeof fixAnswerSchema>;
export type FixRewriteRequest = z.infer<typeof fixRewriteRequestSchema>;
export type FixStartRequest = z.infer<typeof fixStartRequestSchema>;

export interface FixQuestionsResponse {
  questions: FixQuestion[];
  source: "ai" | "fallback";
}

export interface FixRewriteResponse {
  post: string;
  /** Null when the score can't read the post's language (spec 002 US4): no false 0 → 0. */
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
  /** The signed before-and-after card; absent or null when there is nothing worth sharing. */
  share?: FixShare | null;
}

export interface FixShare {
  token: string;
  /** Stock phrases from our own lists that the rewrite cut; the same ones the card shows. */
  cut: string[];
}

/** Why an access code was refused. */
export type CodeProblem = "expired" | "unknown" | "used_up";

export type FixErrorResponse =
  | { error: "validation"; message: string }
  | { error: "code"; reason: CodeProblem; message: string }
  | { error: "quota"; message: string; remaining: 0 }
  /** A free rewrite needs a signed-in Google account (spec 035 D1). */
  | { error: "signin"; message: string }
  | { error: "unavailable"; message: string };
