import { clientIp } from "@/lib/http/clientIp";
import { NextResponse, type NextRequest } from "next/server";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { LlmError } from "@/lib/llm/types";
import { PostGenerator } from "@/lib/studio/generator";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "@/lib/studio/quota";
import { studioRequestSchema, type StudioErrorResponse, type StudioResponse } from "@/lib/studio/schema";
import { scoreGenericness } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";

export const runtime = "nodejs";
export const maxDuration = 30;

const FREE_DAILY_LIMIT = 3;
const LLM_TIMEOUT_MS = 25_000;

// Composition root. The store lives for the lifetime of a warm instance.
const quotaGuard = new QuotaGuard(new MemoryQuotaStore(), {
  freeDailyLimit: FREE_DAILY_LIMIT,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});

function buildGenerator(): PostGenerator | null {
  const llm = createLlmFromEnv(LLM_TIMEOUT_MS);
  return llm ? new PostGenerator(llm) : null;
}

function fail(status: number, body: StudioErrorResponse): NextResponse<StudioErrorResponse> {
  return NextResponse.json(body, { status });
}

export async function POST(request: NextRequest): Promise<NextResponse<StudioResponse | StudioErrorResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = studioRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const input = parsed.data;

  const codeStatus = input.accessCode ? quotaGuard.codeStatus(input.accessCode) : null;
  if (codeStatus === "unknown") {
    return fail(400, { error: "validation", message: "That access code isn't valid. Check the email we sent you." });
  }
  if (codeStatus === "expired") {
    return fail(429, { error: "quota", remaining: 0, message: "This code's Pro period has ended. Pay for another to keep going." });
  }

  const decision = await quotaGuard.check(clientIp(request), input.accessCode);
  if (!decision.allowed) {
    return fail(429, {
      error: "quota",
      message: "You've used your free posts for today. Go Pro to keep going.",
      remaining: 0,
    });
  }

  const generator = buildGenerator();
  if (!generator) {
    return fail(503, { error: "unconfigured", message: "The studio is warming up. Please try again in a few minutes." });
  }

  try {
    const posts = await generator.generate(input);
    const remaining = await quotaGuard.charge(decision);
    const after = scoreGenericness(posts.map((p) => p.text).join("\n\n"), AI_CLICHE_LEXICON);
    const before = scoreGenericness(input.pastPosts, AI_CLICHE_LEXICON);
    return NextResponse.json({ posts, voice: { before, after }, remaining });
  } catch (error: unknown) {
    const detail = error instanceof LlmError ? error.message : "unexpected error";
    console.error(`[studio] generation failed: ${detail}`);
    return fail(502, { error: "upstream", message: "The writer hiccuped. Try again; it won't count against you." });
  }
}
