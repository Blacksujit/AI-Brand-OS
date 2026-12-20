import { NextResponse, type NextRequest } from "next/server";
import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { eligibleCodes } from "@/lib/auth/eligibility";
import { SIGNIN_COOKIE, SIGNIN_COOKIE_MAX_AGE_SECONDS } from "@/app/api/_shared/authServer";
import { clientIp } from "@/lib/http/clientIp";
import { handleInvite } from "@/lib/invite/handler";
import { parseInviteCodes } from "@/lib/invite/invite";
import { parseAccessCodes } from "@/lib/studio/quota";

export const runtime = "nodejs";
export const maxDuration = 10;

const triesQuota = createQuotaGuard("signin", {
  freeDailyLimit: Number(process.env.INVITE_DAILY_TRIES) || 20,
  accessCodes: new Map(),
});

/** Checks the access code before Google sign-in starts (spec 034 sec 7: code holders only). Same checks and limits as /api/invite. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const result = await handleInvite(await request.text(), clientIp(request, process.env.EDGE_SECRET), {
    codes: eligibleCodes(parseInviteCodes(process.env.INVITE_CODES), parseAccessCodes(process.env.STUDIO_ACCESS_CODES), new Date()),
    secret: process.env.QUOTA_HASH_SECRET?.trim() ?? "",
    allow: async (ip) => (await triesQuota.reserve(ip, undefined)).allowed,
    log: (line) => console.warn(line.replace("[invite]", "[signin-code]")),
  });
  const response = NextResponse.json(result.body, { status: result.status });
  if (result.status === 200) {
    response.cookies.set(SIGNIN_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SIGNIN_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return response;
}
