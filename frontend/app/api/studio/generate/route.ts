import { NextResponse, type NextRequest } from "next/server";
import { GeminiClient } from "@/lib/llm/gemini";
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
// gemini-2.5-* returns 404 for projects created after Google's 2026 cutover; 3.8-flash exceeds the
// 25s budget (thinking), so the low-latency flash-lite tier is the default. Override with GEMINI_MODEL.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Composition root. The store lives for the lifetime of a warm instance.
const quotaGuard = new QuotaGuard(new MemoryQuotaStore(), {
  freeDailyLimit: FREE_DAILY_LIMIT,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});

function buildGenerator(): PostGenerator | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return new PostGenerator(new GeminiClient({ apiKey, model, timeoutMs: LLM_TIMEOUT_MS }));
}

function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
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

  if (input.accessCode && !quotaGuard.isKnownCode(input.accessCode)) {
    return fail(400, { error: "validation", message: "That access code isn't valid. Check the email we sent you." });
  }

  const decision = await quotaGuard.check(clientIp(request), input.accessCode);
  if (!decision.allowed) {
    return fail(429, {
      error: "quota",
      message: "You've used your free posts for today. Grab a pack to keep going.",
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
