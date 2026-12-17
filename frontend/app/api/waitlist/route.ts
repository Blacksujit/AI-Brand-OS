import { NextResponse, type NextRequest } from "next/server";
import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { currentStage } from "@/lib/config/stage";
import { clientIp } from "@/lib/http/clientIp";
import { handleWaitlist } from "@/lib/waitlist/handler";
import { createWaitlistStore } from "@/lib/waitlist/store";

export const runtime = "nodejs";
export const maxDuration = 10;

const DEFAULT_DAILY_TRIES = 10;

// Composition root. A visitor's tries per day share the quota store the other routes use (Upstash, memory as backup).
const triesQuota = createQuotaGuard("waitlist", {
  freeDailyLimit: Number(process.env.WAITLIST_DAILY_TRIES) || DEFAULT_DAILY_TRIES,
  accessCodes: new Map(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const result = await handleWaitlist(await request.text(), clientIp(request, process.env.EDGE_SECRET), {
    store: createWaitlistStore(process.env, currentStage()),
    // A try counts even when it works: the allowance is against sign-up attempts, not failures.
    allow: async (ip) => (await triesQuota.reserve(ip, undefined)).allowed,
    log: (line) => console.warn(line),
  });
  return NextResponse.json(result.body, { status: result.status });
}
