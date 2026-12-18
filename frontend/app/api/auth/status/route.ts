import { NextResponse, type NextRequest } from "next/server";
import { authEnv, supabaseFor } from "@/app/api/_shared/authServer";

export const runtime = "nodejs";
export const maxDuration = 10;

/** Whether this browser has a signed-in session, so the page knows if sync applies. Never says who, never caches. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const respond = (signedIn: boolean) => NextResponse.json({ signedIn }, { headers: { "cache-control": "no-store" } });
  const env = authEnv();
  if (!env) return respond(false);
  const { client, apply } = supabaseFor(request, env);
  try {
    // getUser asks Supabase to verify the token; a copied or expired cookie is not "signed in".
    const { data, error } = await client.auth.getUser();
    return apply(respond(!error && Boolean(data.user)));
  } catch {
    return respond(false);
  }
}
