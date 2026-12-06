import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/clientIp";
import { gatePost, type NotAPostResponse } from "@/app/api/_shared/gateResponse";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { FixCoach, type VoiceCheck } from "@/lib/fix/coach";
import { rewritePromptVersion } from "@/lib/prompts/fix";
import { voiceBaseline } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { fixRewriteRequestSchema, type FixErrorResponse, type FixRewriteResponse } from "@/lib/fix/schema";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "@/lib/studio/quota";
import { scoreGenericness } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";
import { freeAllowance } from "@/lib/vault/select";
import { SOURCE_LEXICON } from "@/lib/sources/defaults";

export const runtime = "nodejs";
export const maxDuration = 30;

// Two calls at most (see FixCoach.rewrite) must fit in maxDuration; three channel versions take longer than one.
const LLM_TIMEOUT_MS = 14_000;
const DEFAULT_FREE_DAILY = 3;
/** Versions a paid code unlocks (spec 04 F1, F2). */
const PRO_CHANNELS: readonly ExtraChannel[] = ["x", "threads"];

// Composition root. Pro subscriptions and done-for-you orders issue access codes (STUDIO_ACCESS_CODES) that raise the limit;
// a Pro code carries an expiry date (spec 04 Phase A). Accounts replace codes in Phase B.
const fixQuota = new QuotaGuard(new MemoryQuotaStore(), {
  freeDailyLimit: Number(process.env.FIX_FREE_DAILY) || DEFAULT_FREE_DAILY,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});

function fail(status: number, body: FixErrorResponse): NextResponse<FixErrorResponse> {
  return NextResponse.json(body, { status });
}

/** Rewrites a post with only the author's facts. Charged against the fix quota on success only. */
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
    return fail(400, { error: "validation", message: "That access code isn't valid. Check the email we sent you." });
  }
  if (codeStatus === "expired") {
    return fail(402, { error: "quota", remaining: 0, message: "Your Pro month has ended. Renew to keep fixing posts." });
  }
  const pro = codeStatus === "valid";
  // Free rewrites use at most the free vault size, whatever the browser sent (spec 001 FR-011).
  const facts = freeAllowance(sentFacts, pro);

  const decision = await fixQuota.check(clientIp(request), accessCode);
  if (!decision.allowed) {
    return fail(402, {
      error: "quota",
      remaining: 0,
      message: pro ? "You've used this month's fixes. They reset when your plan renews." : "That's today's free fixes. Pro gives you 200 a month.",
    });
  }

  const llm = createLlmFromEnv(LLM_TIMEOUT_MS);
  if (!llm) return fail(503, { error: "unavailable", message: "The rewriter is offline right now. Try again soon." });

  // Baseline from the exemplars the server received, never from a client-sent number.
  const baseline = voice ? voiceBaseline(voice.exemplars, DEFAULT_VOICE_METRICS) : null;
  const voiceCheck: VoiceCheck | undefined =
    voice && baseline !== null ? { voice, baseline, score: DEFAULT_VOICE_METRICS.genericScore } : undefined;

  try {
    const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(post, answers, {
      channels: pro ? PRO_CHANNELS : [],
      voice: voiceCheck,
      facts,
    });
    const remaining = await fixQuota.charge(decision);
    return NextResponse.json({
      post: outcome.post,
      // No false 0 → 0 for a post the English-only score can't read (spec 002 US4); quota is charged as usual.
      before: scorable ? scoreGenericness(post, AI_CLICHE_LEXICON).score : null,
      after: scorable ? scoreGenericness(outcome.post, AI_CLICHE_LEXICON).score : null,
      unsupported: outcome.unsupported,
      sentences: outcome.sentences,
      names: outcome.names,
      remaining,
      versions: outcome.versions,
      locked: pro ? [] : [...PRO_CHANNELS],
      voiced: voiceCheck !== undefined,
      baseline,
      promptVersion: rewritePromptVersion({ voiced: voiceCheck !== undefined, withFacts: facts.length > 0 }),
    });
  } catch (error: unknown) {
    console.error(`[fix/rewrite] model failed: ${error instanceof Error ? error.message : "unknown"}`);
    return fail(503, { error: "unavailable", message: "The rewrite didn't come out right. Try once more." });
  }
}
