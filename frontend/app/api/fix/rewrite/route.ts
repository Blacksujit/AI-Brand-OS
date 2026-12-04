import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/clientIp";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { FixCoach } from "@/lib/fix/coach";
import { fixRewriteRequestSchema, type FixErrorResponse, type FixRewriteResponse } from "@/lib/fix/schema";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "@/lib/studio/quota";
import { scoreGenericness } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";

export const runtime = "nodejs";
export const maxDuration = 30;

const LLM_TIMEOUT_MS = 12_000;
const DEFAULT_FREE_DAILY = 3;

// Composition root. Paid packs issue access codes (STUDIO_ACCESS_CODES) that raise the limit.
const fixQuota = new QuotaGuard(new MemoryQuotaStore(), {
  freeDailyLimit: Number(process.env.FIX_FREE_DAILY) || DEFAULT_FREE_DAILY,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});

function fail(status: number, body: FixErrorResponse): NextResponse<FixErrorResponse> {
  return NextResponse.json(body, { status });
}

/** Rewrites a post with only the author's facts. Charged against the fix quota on success only. */
export async function POST(request: NextRequest): Promise<NextResponse<FixRewriteResponse | FixErrorResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = fixRewriteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const { post, answers, accessCode } = parsed.data;

  if (accessCode && !fixQuota.isKnownCode(accessCode)) {
    return fail(400, { error: "validation", message: "That access code isn't valid. Check the email we sent you." });
  }

  const decision = await fixQuota.check(clientIp(request), accessCode);
  if (!decision.allowed) {
    return fail(402, {
      error: "quota",
      remaining: 0,
      message: "That's today's free fixes. A pack gives you more, and they never expire.",
    });
  }

  const llm = createLlmFromEnv(LLM_TIMEOUT_MS);
  if (!llm) return fail(503, { error: "unavailable", message: "The rewriter is offline right now. Try again soon." });

  try {
    const outcome = await new FixCoach(llm).rewrite(post, answers);
    const remaining = await fixQuota.charge(decision);
    return NextResponse.json({
      post: outcome.post,
      before: scoreGenericness(post, AI_CLICHE_LEXICON).score,
      after: scoreGenericness(outcome.post, AI_CLICHE_LEXICON).score,
      unsupported: outcome.unsupported,
      remaining,
    });
  } catch (error: unknown) {
    console.error(`[fix/rewrite] model failed: ${error instanceof Error ? error.message : "unknown"}`);
    return fail(503, { error: "unavailable", message: "The rewrite didn't come out right. Try once more." });
  }
}
