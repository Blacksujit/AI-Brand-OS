import { NextResponse, type NextRequest } from "next/server";
import { eligibleCodes, proofCookieValid } from "@/lib/auth/eligibility";
import { afterSignInUrl } from "@/lib/auth/redirects";
import { exchangeFailureLog, hasCodeVerifierCookie } from "@/lib/auth/signinLog";
import { SIGNIN_COOKIE, authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { parseInviteCodes } from "@/lib/invite/invite";
import { parseAccessCodes } from "@/lib/studio/quota";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Google sends the visitor back here. The session is kept only if the access code is still eligible. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));
  const env = authEnv();
  const code = request.nextUrl.searchParams.get("code");
  if (!env || !code) return go("/login?problem=failed");

  const eligible = eligibleCodes(parseInviteCodes(process.env.INVITE_CODES), parseAccessCodes(process.env.STUDIO_ACCESS_CODES), new Date());
  if (!proofCookieValid(request.cookies.get(SIGNIN_COOKIE)?.value, eligible, process.env.QUOTA_HASH_SECRET?.trim() ?? "")) {
    console.warn(`[signin] callback refused: access-code cookie ${request.cookies.has(SIGNIN_COOKIE) ? "invalid" : "missing"}`);
    return go("/login?problem=code");
  }

  const { client, apply } = supabaseFor(request, env);
  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error) {
    console.warn(exchangeFailureLog(error, hasCodeVerifierCookie(request.cookies.getAll().map((c) => c.name))));
    return apply(go("/login?problem=failed"));
  }
  const response = apply(NextResponse.redirect(afterSignInUrl(request.nextUrl.origin)));
  response.cookies.delete(SIGNIN_COOKIE);
  return response;
}
