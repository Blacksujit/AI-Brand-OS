import { NextResponse, type NextRequest } from "next/server";
import { eligibleCodes, proofCookieValid } from "@/lib/auth/eligibility";
import { SIGNIN_COOKIE, authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { parseInviteCodes } from "@/lib/invite/invite";
import { parseAccessCodes } from "@/lib/studio/quota";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Starts Google sign-in, but only for someone who just entered an eligible access code. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const back = (reason: string) => NextResponse.redirect(new URL(`/login?problem=${reason}`, request.nextUrl.origin));
  const env = authEnv();
  if (!env) return back("unavailable");

  const eligible = eligibleCodes(parseInviteCodes(process.env.INVITE_CODES), parseAccessCodes(process.env.STUDIO_ACCESS_CODES), new Date());
  if (!proofCookieValid(request.cookies.get(SIGNIN_COOKIE)?.value, eligible, process.env.QUOTA_HASH_SECRET?.trim() ?? "")) return back("code");

  const { client, apply } = supabaseFor(request, env);
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: new URL("/auth/callback", request.nextUrl.origin).toString(), skipBrowserRedirect: true },
  });
  if (error || !data.url) {
    console.warn("[signin] could not start Google sign-in");
    return back("unavailable");
  }
  return apply(NextResponse.redirect(data.url));
}
