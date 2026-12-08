import { NextResponse, type NextRequest } from "next/server";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { FixCoach } from "@/lib/fix/coach";
import { SOURCE_LEXICON } from "@/lib/sources/defaults";
import { fallbackQuestions } from "@/lib/fix/core";
import { fixQuestionsRequestSchema, type FixErrorResponse, type FixQuestion, type FixQuestionsResponse } from "@/lib/fix/schema";
import { FALLBACK_QUESTION_COPY } from "@/lib/prompts/fix";
import { scoreGenericness } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";

export const runtime = "nodejs";
export const maxDuration = 20;

// Two calls and the 1.5 s wait after a slow 503 (see retryWhenBusy) must fit in maxDuration: 18.5 s at most.
const LLM_TIMEOUT_MS = 8_500;

/** Interview questions for a post. Free and never fails: deterministic questions when the model is unavailable. */
export async function POST(request: NextRequest): Promise<NextResponse<FixQuestionsResponse | FixErrorResponse | NotAPostResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = fixQuestionsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }
  const { post } = parsed.data;

  // Junk never reaches the model or the fix quota (spec 002 FR-007).
  const { refusal } = gatePost(post, "questions");
  if (refusal) return refusal;
  const report = scoreGenericness(post, AI_CLICHE_LEXICON);

  let questions: FixQuestion[] | null = null;
  const llm = createLlmFromEnv(LLM_TIMEOUT_MS);
  if (llm) {
    try {
      questions = await new FixCoach(llm, SOURCE_LEXICON).questions(post, report);
    } catch (error: unknown) {
      console.error(`[fix/questions] model failed: ${error instanceof Error ? error.message : "unknown"}`);
    }
  }
  return NextResponse.json({
    questions: questions ?? fallbackQuestions(post, report, FALLBACK_QUESTION_COPY),
    source: questions ? "ai" : "fallback",
  });
}
