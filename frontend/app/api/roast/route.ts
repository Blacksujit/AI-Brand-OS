import { clientIp } from "@/lib/http/clientIp";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { GATE_COPY } from "@/lib/gate/copy";
import { NextResponse, type NextRequest } from "next/server";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import {
  FALLBACK_CLEAN_LINES,
  FALLBACK_HEADLINES,
  FALLBACK_LINES,
  FALLBACK_TRANSLATION,
} from "@/lib/prompts/roast";
import { scoreBand } from "@/lib/roast/band";
import { fallbackRoast, type FallbackCopy } from "@/lib/roast/core";
import { Roaster } from "@/lib/roast/roaster";
import { createCardSignerFromEnv } from "@/lib/roast/signerFromEnv";
import {
  roastRequestSchema,
  type Roast,
  type RoastErrorResponse,
  type RoastResponse,
  type ScoredRoastResponse,
} from "@/lib/roast/schema";
import { MemoryQuotaStore, QuotaGuard } from "@/lib/studio/quota";
import { slopReport } from "@/lib/roast/score";

export const runtime = "nodejs";
export const maxDuration = 20;

// Two calls and the 1.5 s wait after a slow 503 (see retryWhenBusy) must fit in maxDuration: 18.5 s at most.
const LLM_TIMEOUT_MS = 8_500;
const DEFAULT_FREE_DAILY = 10;

const FALLBACK_COPY: FallbackCopy = {
  lines: FALLBACK_LINES,
  cleanLines: FALLBACK_CLEAN_LINES,
  headlines: FALLBACK_HEADLINES,
  translation: FALLBACK_TRANSLATION,
};

// Composition root. Roasts get their own quota so they never eat into Studio runs.
const roastQuota = new QuotaGuard(new MemoryQuotaStore(), {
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
  const band = scoreBand(report.score);

  let roast: Roast | null = null;
  const llm = createLlmFromEnv(LLM_TIMEOUT_MS);
  const decision = await roastQuota.check(clientIp(request), undefined);
  if (llm && decision.allowed) {
    try {
      roast = await new Roaster(llm).roast(post, report);
      await roastQuota.charge(decision);
    } catch (error: unknown) {
      console.error(`[roast] model roast failed: ${error instanceof Error ? error.message : "unknown"}`);
    }
  }
  const source: ScoredRoastResponse["source"] = roast ? "ai" : "fallback";
  const finalRoast = roast ?? fallbackRoast(report, band.key, FALLBACK_COPY);

  const signer = createCardSignerFromEnv();
  const token = signer ? signer.sign({ s: report.score, h: finalRoast.headline }) : null;

  return NextResponse.json({
    scored: true,
    score: report.score,
    band: band.key,
    signals: report.signals,
    roast: finalRoast,
    source,
    share: { token },
  });
}
