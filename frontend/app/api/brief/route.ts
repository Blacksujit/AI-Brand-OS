import { withModelBudget } from "@/app/api/_shared/quotaStore";
import { NextResponse, type NextRequest } from "next/server";
import { fixQuota } from "@/app/api/_shared/fixQuota";
import { briefRequestSchema, type BriefErrorResponse, type BriefResponse } from "@/lib/brief/schema";
import { BriefService } from "@/lib/brief/service";
import { clientIp } from "@/lib/http/clientIp";
import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { SOURCE_LEXICON } from "@/lib/sources/defaults";

export const runtime = "nodejs";
export const maxDuration = 30;

// Two calls at most, and the wait for a busy model (see writeGrounded), must fit in maxDuration:
// 29.5 s at most, with 1 s each to reserve and give back a fix.
const LLM_TIMEOUT_MS = 13_000;

/** The Monday brief (Pro): answers about the author's week become one post. Contract: specs/004-monday-brief/contracts/api.md. */
export async function POST(request: NextRequest): Promise<NextResponse<BriefResponse | BriefErrorResponse>> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = briefRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", message: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 },
    );
  }
  const service = new BriefService({
    quota: fixQuota,
    llm: withModelBudget(createLlmFromEnv(LLM_TIMEOUT_MS)),
    lexicon: SOURCE_LEXICON,
    onModelError: (reason) => console.error(`[brief] model failed: ${reason}`),
  });
  const result = await service.run(parsed.data, clientIp(request, process.env.EDGE_SECRET));
  return NextResponse.json(result.body, { status: result.status });
}
