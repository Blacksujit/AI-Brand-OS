import { NextResponse, type NextRequest } from "next/server";
import { clientIp } from "@/lib/http/clientIp";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { MemoryQuotaStore, QuotaGuard } from "@/lib/studio/quota";
import { TALK_LIMITS, TALK_MODEL, type TalkErrorResponse, type TalkResponse } from "@/lib/talk/schema";
import { TalkService } from "@/lib/talk/service";
import { Transcriber } from "@/lib/talk/transcriber";

export const runtime = "nodejs";
export const maxDuration = 30;

// Two calls and the wait between them (see Transcriber) must fit in maxDuration.
const LLM_TIMEOUT_MS = 13_000;

// Its own store, so talking never uses up a fix. Per server instance: see MemoryQuotaStore.
const talkQuota = new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: TALK_LIMITS.perDay, accessCodes: new Map() });

/** Turns a recording (the raw body) into English text. The audio is held in memory for this request only. */
export async function POST(request: NextRequest): Promise<NextResponse<TalkResponse | TalkErrorResponse>> {
  const bytes = new Uint8Array(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  const llm = createLlmFromEnv(LLM_TIMEOUT_MS, TALK_MODEL);
  const service = new TalkService({
    quota: talkQuota,
    transcriber: llm && new Transcriber(llm),
    onModelError: (reason) => console.error(`[transcribe] model failed: ${reason}`),
  });
  const { status, body } = await service.run(request.headers.get("content-type"), bytes, clientIp(request));
  return NextResponse.json(body, { status });
}
