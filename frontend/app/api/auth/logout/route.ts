import { NextResponse, type NextRequest } from "next/server";
import { authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { AFTER_SIGN_OUT_PATH } from "@/lib/auth/redirects";

export const runtime = "nodejs";
export const maxDuration = 10;

/** POST only, so a link or an image on another site cannot sign anyone out. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const env = authEnv();
  const response = NextResponse.redirect(new URL(AFTER_SIGN_OUT_PATH, request.nextUrl.origin), 303);
  if (!env) return response;
  const { client, apply } = supabaseFor(request, env);
  await client.auth.signOut();
  return apply(response);
}
