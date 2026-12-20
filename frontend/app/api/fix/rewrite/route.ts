import { withModelBudget } from "@/app/api/_shared/quotaStore";
import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/clientIp";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { isBusy } from "@/lib/llm/busy";
import { DailyLimitError } from "@/lib/llm/types";
import { createRewriteLlmFromEnv } from "@/lib/llm/fromEnv";
import { fixQuota } from "@/app/api/_shared/fixQuota";
import { FixCoach } from "@/lib/fix/coach";
import { voiceCheckFor } from "@/lib/fix/voiceCheck";
import { rewritePromptVersion } from "@/lib/prompts/fix";
import { PRO_CHANNELS } from "@/lib/prompts/channels";
import { fixRewriteRequestSchema, type FixErrorResponse, type FixRewriteResponse } from "@/lib/fix/schema";
import { slopReport } from "@/lib/roast/score";
import { freeAllowance } from "@/lib/vault/select";
import { SOURCE_LEXICON } from "@/lib/sources/defaults";

export const runtime = "nodejs";
// REWRITE_TIME in lib/llm/fromEnv.ts must fit in this, with 1 s each to reserve and give back a fix.
export const maxDuration = 30;

function fail(status: number, body: FixErrorResponse): NextResponse<FixErrorResponse> {
  return NextResponse.json(body, { status });
}

/** Rewrites a post with only the author's facts. Takes one fix, given back when the rewrite fails. */
export async function POST(request: NextRequest): Promise<NextResponse<FixRewriteResponse | FixErrorResponse | NotAPostResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = fixRewriteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const { post, answers, accessCode, voice, facts: sentFacts = [] } = parsed.data;

  // Junk never reaches the model or the fix quota (spec 002 FR-007).
  const { refusal, scorable } = gatePost(post, "rewrite");
  if (refusal) return refusal;

  const codeStatus = accessCode ? fixQuota.codeStatus(accessCode) : null;
  if (codeStatus === "unknown") {
    return fail(400, { error: "code", reason: "unknown", message: "That access code isn't valid. Check the email we sent you." });
  }
  if (codeStatus === "expired") {
    return fail(402, {
      error: "code",
      reason: "expired",
      message: "This code's Pro period has ended. Pay for another to keep fixing posts.",
    });
  }
  const pro = codeStatus === "valid";
  // Free rewrites use at most the free vault size, whatever the browser sent (spec 001 FR-011).
  const facts = freeAllowance(sentFacts, pro);

  const fix = await fixQuota.reserve(clientIp(request, process.env.EDGE_SECRET), accessCode);
  if (!fix.allowed && pro) {
    return fail(402, {
      error: "code",
      reason: "used_up",
      // A code's fixes never reset (QuotaGuard counts per code): another payment brings another code.
      message: "You've used every fix on this code. Need more? Pay for another period and we'll email you a new code.",
    });
  }
  if (!fix.allowed) {
    return fail(402, { error: "quota", remaining: 0, message: "That's today's free fixes. Pro gives you 200 a month." });
  }

  const llm = withModelBudget(createRewriteLlmFromEnv((message) => console.warn(`[fix/rewrite] ${message}`)));
  if (!llm) {
    await fix.release();
    return fail(503, { error: "unavailable", message: "The rewriter is offline right now. Try again soon." });
  }

  const voiceCheck = voiceCheckFor(voice);

  try {
    const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(post, answers, {
      channels: pro ? PRO_CHANNELS : [],
      voice: voiceCheck,
      facts,
    });
    return NextResponse.json({
      post: outcome.post,
      // No false 0 → 0 for a post the English-only score can't read (spec 002 US4); quota is charged as usual.
      before: scorable ? slopReport(post).score : null,
      after: scorable ? slopReport(outcome.post).score : null,
      unsupported: outcome.unsupported,
      sentences: outcome.sentences,
      names: outcome.names,
      remaining: fix.remaining,
      versions: outcome.versions,
      locked: pro ? [] : [...PRO_CHANNELS],
      voiced: voiceCheck !== undefined,
      baseline: voiceCheck?.baseline ?? null,
      promptVersion: rewritePromptVersion({ voiced: voiceCheck !== undefined, withFacts: facts.length > 0 }),
    });
  } catch (error: unknown) {
    await fix.release();
    console.error(`[fix/rewrite] model failed: ${error instanceof Error ? error.message : "unknown"}`);
    if (error instanceof DailyLimitError) {
      return fail(503, {
        error: "unavailable",
        message: "We've reached our writing limit for today. Try again tomorrow. This didn't use a fix.",
      });
    }
    return fail(503, {
      error: "unavailable",
      message: isBusy(error)
        ? "We're busy right now. Try again in a minute. This didn't use a fix."
        : "The rewrite didn't come out right. Try once more.",
    });
  }
}
