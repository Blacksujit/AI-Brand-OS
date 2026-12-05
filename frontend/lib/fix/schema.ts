import { z } from "zod";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import type { ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";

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

export const fixRewriteRequestSchema = z.object({
  post: postField,
  answers: z
    .array(fixAnswerSchema)
    .max(3)
    .refine((answers) => answers.some((a) => a.answer.length > 0), "Answer at least one question, even in a few words."),
  accessCode: z.string().trim().max(64).optional(),
});

export type FixAnswer = z.infer<typeof fixAnswerSchema>;
export type FixRewriteRequest = z.infer<typeof fixRewriteRequestSchema>;

export interface FixQuestionsResponse {
  questions: FixQuestion[];
  source: "ai" | "fallback";
}

export interface FixRewriteResponse {
  post: string;
  before: number;
  after: number;
  /** Numbers in the rewrite that the user never gave. Shown as "check this". */
  unsupported: string[];
  remaining: number;
  /** X and Threads versions, for paid codes only. */
  versions: ChannelVersion[];
  /** Channels whose versions need Pro; the UI shows them locked. */
  locked: ExtraChannel[];
}

export type FixErrorResponse =
  | { error: "validation"; message: string }
  | { error: "quota"; message: string; remaining: 0 }
  | { error: "unavailable"; message: string };
