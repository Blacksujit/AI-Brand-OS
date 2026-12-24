import { clientIp } from "@/lib/http/clientIp";
import { createQuotaGuard, withModelBudget } from "@/app/api/_shared/quotaStore";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { GATE_COPY } from "@/lib/gate/copy";
import { Judge, type JudgeResult } from "@/lib/judge/judge";
import { judgedScore } from "@/lib/judge/merge";
import { NextResponse, type NextRequest } from "next/server";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { DailyLimitError } from "@/lib/llm/types";
import { FALLBACK_ROAST_COPY } from "@/lib/prompts/roast";
import { scoreBand } from "@/lib/roast/band";
import { fallbackRoast } from "@/lib/roast/core";
import { Roaster } from "@/lib/roast/roaster";
import { createCardSignerFromEnv } from "@/lib/roast/signerFromEnv";
import {
  roastRequestSchema,
  type Roast,
  type RoastErrorResponse,
  type RoastResponse,
  type ScoredRoastResponse,
} from "@/lib/roast/schema";
import { slopReport } from "@/lib/roast/score";

export const runtime = "nodejs";
export const maxDuration = 22;

// Two calls and the 1.5 s wait after a slow 503 (see retryWhenBusy) must fit in maxDuration: 20.5 s at most,
// with 1 s each to reserve and give back a roast.
const LLM_TIMEOUT_MS = 8_500;
const DEFAULT_FREE_DAILY = 10;

// Composition root. Roasts get their own quota so they never eat into Studio runs.
const roastQuota = createQuotaGuard("roast", {
  freeDailyLimit: Number(process.env.ROAST_FREE_DAILY) || DEFAULT_FREE_DAILY,
  accessCodes: new Map(),
});

export async function POST(request: NextRequest): Promise<NextResponse<RoastResponse | RoastErrorResponse | NotAPostResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = roastRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }
  const { post } = parsed.data;

  // Junk never reaches scoring, the quota or the model (spec 002 FR-007).
  const { refusal, scorable } = gatePost(post, "roast");
  if (refusal) return refusal;
  // The score reads English only: say so instead of a false 0. No model call, no roast quota (spec 002 US4).
  if (!scorable) return NextResponse.json({ scored: false, reason: "not-english", message: GATE_COPY["not-english"] });

  const report = slopReport(post);

  let roast: Roast | null = null;
  let read: JudgeResult | null = null;
  // Asking again can only help when the model was asked and failed; no key or no quota left will not change.
  let retryable = false;
  const llm = withModelBudget(createLlmFromEnv(LLM_TIMEOUT_MS));
  const turn = llm ? await roastQuota.reserve(clientIp(request, process.env.EDGE_SECRET), undefined) : null;
  if (llm && turn?.allowed) {
    try {
      // The judge reads beside the roaster, so the user waits for the slower of the two, not both.
      const judging = process.env.JUDGE_ENABLED !== "false" ? new Judge(llm).read(post).catch((error: unknown) => {
        console.error(`[roast] judge failed, rules score: ${error instanceof Error ? `${error.name}: ${error.message}` : "unknown"}`);
        return null;
      }) : Promise.resolve(null);
      [roast, read] = await Promise.all([new Roaster(llm).roast(post, report), judging]);
    } catch (error: unknown) {
      await turn.release();
      // The site-wide model cap is spent for today, so Try again cannot work until tomorrow.
      retryable = !(error instanceof DailyLimitError);
      // Class and message only, never the post (it is the user's text).
      console.error(
        `[roast] model failed, rules-only: ${error instanceof Error ? `${error.name}: ${error.message}` : "unknown"}`,
      );
    }
  }
  // The label is what the eval measured, so a judged post shows the judge's score; otherwise the rules' own.
  const score = read ? judgedScore(read) : report.score;
  const band = scoreBand(score);
  const source: ScoredRoastResponse["source"] = roast ? "ai" : "rules-only";
  const finalRoast = roast ?? fallbackRoast(report, band.key, FALLBACK_ROAST_COPY);

  const signer = createCardSignerFromEnv();
  const token = signer ? signer.sign({ s: score, h: finalRoast.headline }) : null;

  return NextResponse.json({
    scored: true,
    score,
    band: band.key,
    signals: report.signals,
    roast: finalRoast,
    source,
    retryable,
    share: { token },
    judgeSpans: read?.spans ?? [],
  });
}
