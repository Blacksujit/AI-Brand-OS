import { NextResponse, type NextRequest } from "next/server";
import { afterSignInUrl, safeNextPath } from "@/lib/auth/redirects";
import { exchangeFailureLog, hasCodeVerifierCookie } from "@/lib/auth/signinLog";
import { NEXT_COOKIE, authEnv, supabaseFor } from "@/app/api/_shared/authServer";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Google sends the visitor back here; the session is made and they return to the page they started from. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));
  const env = authEnv();
  const code = request.nextUrl.searchParams.get("code");
  if (!env || !code) return go("/login?problem=failed");

  const { client, apply } = supabaseFor(request, env);
  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error) {
    console.warn(exchangeFailureLog(error, hasCodeVerifierCookie(request.cookies.getAll().map((c) => c.name))));
    return apply(go("/login?problem=failed"));
  }
  const next = safeNextPath(request.cookies.get(NEXT_COOKIE)?.value);
  const response = apply(NextResponse.redirect(afterSignInUrl(request.nextUrl.origin, next)));
  response.cookies.delete(NEXT_COOKIE);
  return response;
}
