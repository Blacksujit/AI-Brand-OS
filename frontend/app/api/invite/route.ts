import { NextResponse, type NextRequest } from "next/server";
import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { clientIp } from "@/lib/http/clientIp";
import { handleInvite } from "@/lib/invite/handler";
import { INVITE_COOKIE, INVITE_COOKIE_MAX_AGE_SECONDS, parseInviteCodes } from "@/lib/invite/invite";

export const runtime = "nodejs";
export const maxDuration = 10;

const DEFAULT_DAILY_TRIES = 20;

const triesQuota = createQuotaGuard("invite", {
  freeDailyLimit: Number(process.env.INVITE_DAILY_TRIES) || DEFAULT_DAILY_TRIES,
  accessCodes: new Map(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const result = await handleInvite(await request.text(), clientIp(request, process.env.EDGE_SECRET), {
    codes: parseInviteCodes(process.env.INVITE_CODES),
    secret: process.env.QUOTA_HASH_SECRET?.trim() ?? "",
    allow: async (ip) => (await triesQuota.reserve(ip, undefined)).allowed,
    log: (line) => console.warn(line),
  });
  const response = NextResponse.json(result.body, { status: result.status });
  if (result.status === 200) {
    response.cookies.set(INVITE_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: INVITE_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return response;
}
