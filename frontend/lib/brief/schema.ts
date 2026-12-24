import { z } from "@/lib/validation/zod";
import { FIX_ANSWER_MAX, rewriteFactSchema, rewriteVoiceSchema, type FixRewriteResponse } from "@/lib/fix/schema";
import { BRIEF_KINDS } from "@/lib/brief/questions";
import { BRIEF_QUESTIONS } from "@/lib/prompts/brief";
import { VAULT_LIMITS } from "@/lib/vault/vault";

const QUESTION_IDS: ReadonlySet<string> = new Set(BRIEF_QUESTIONS.map((q) => q.id));

/** The browser sends question ids; the server looks the text up (plan ADR-005). Contract: specs/004-monday-brief/contracts/api.md. */
export const briefRequestSchema = z.object({
  answers: z
    .array(
      z.object({
        id: z.string().refine((id) => QUESTION_IDS.has(id), "These questions have changed. Reload the page."),
        answer: z.string().trim().max(FIX_ANSWER_MAX, `Keep each answer under ${FIX_ANSWER_MAX} characters.`),
      }),
    )
    .min(1)
    .max(BRIEF_KINDS.length)
    .refine((answers) => new Set(answers.map((a) => a.id)).size === answers.length, "Answer each question once."),
  accessCode: z.string().trim().max(64).optional(),
  voice: rewriteVoiceSchema.optional(),
  facts: z.array(rewriteFactSchema).max(VAULT_LIMITS.perRequest, "Too many saved facts in one brief.").optional(),
});

export type BriefRequest = z.infer<typeof briefRequestSchema>;
export type BriefAnswer = BriefRequest["answers"][number];

/** A rewrite's response, so one result screen shows both; there was no draft, so no "before". */
export interface BriefResponse extends FixRewriteResponse {
  before: null;
}

export interface BriefErrorResponse {
  /** "pro": the code is missing, unknown or expired. "answers": too thin, junk or abuse. */
  error: "validation" | "pro" | "quota" | "answers" | "unavailable";
  message: string;
}
