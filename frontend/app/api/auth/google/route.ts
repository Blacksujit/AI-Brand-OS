import { NextResponse, type NextRequest } from "next/server";
import { NEXT_COOKIE, NEXT_COOKIE_MAX_AGE_SECONDS, authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { publicOrigin } from "@/lib/http/host";
import { safeNextPath } from "@/lib/auth/redirects";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Starts Google sign-in for anyone. `?next=` is kept only when it is one of our own pages. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const back = (reason: string) => NextResponse.redirect(new URL(`/login?problem=${reason}`, publicOrigin(request)));
  const env = authEnv();
  if (!env) return back("unavailable");

  const { client, apply } = supabaseFor(request, env);
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", publicOrigin(request)).toString(),
      skipBrowserRedirect: true,
      // Without this, Google silently reuses the last account after a sign-out (spec 038).
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.warn("[signin] could not start Google sign-in");
    return back("unavailable");
  }
  const response = apply(NextResponse.redirect(data.url));
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  if (next) {
    response.cookies.set(NEXT_COOKIE, next, {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: NEXT_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return response;
}
