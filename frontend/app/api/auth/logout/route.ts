import { NextResponse, type NextRequest } from "next/server";
import { authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { publicOrigin } from "@/lib/http/host";
import { AFTER_SIGN_OUT_PATH } from "@/lib/auth/redirects";
import { isSessionCookie } from "@/lib/auth/sessionHint";

export const runtime = "nodejs";
export const maxDuration = 10;

/** POST only, so a link or an image on another site cannot sign anyone out. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const env = authEnv();
  const response = NextResponse.redirect(new URL(AFTER_SIGN_OUT_PATH, publicOrigin(request)), 303);
  if (env) {
    const { client, apply } = supabaseFor(request, env);
    try {
      const { error } = await client.auth.signOut();
      if (error) console.warn("[signout] Supabase did not end the session; clearing it in this browser only");
    } catch {
      console.warn("[signout] Supabase could not be reached; clearing the session in this browser only");
    }
    apply(response);
  }
  // Last, so a session refreshed on the way can't be written back: signing out always works in this browser.
  for (const { name } of request.cookies.getAll()) {
    if (isSessionCookie(name)) response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
