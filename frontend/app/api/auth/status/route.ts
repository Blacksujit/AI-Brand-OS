import { NextResponse, type NextRequest } from "next/server";
import { authEnv, supabaseFor } from "@/app/api/_shared/authServer";
import { firstNameOf } from "@/lib/auth/profile";

export const runtime = "nodejs";
export const maxDuration = 10;
// Without this, a build that lacks the sign-in settings would freeze "signed out" as the answer for everyone.
export const dynamic = "force-dynamic";

export type AuthStatus = { signedIn: false } | { signedIn: true; email?: string; firstName?: string };

/**
 * Whether this browser has a signed-in session, and for the account menu who it is (spec 036 S1).
 * Only ever about the caller's own verified session; never cached.
 */
export async function GET(request: NextRequest): Promise<NextResponse<AuthStatus>> {
  const respond = (body: AuthStatus) => NextResponse.json(body, { headers: { "cache-control": "no-store" } });
  const env = authEnv();
  if (!env) return respond({ signedIn: false });
  const { client, apply } = supabaseFor(request, env);
  try {
    // getUser asks Supabase to verify the token; a copied or expired cookie is not "signed in".
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return apply(respond({ signedIn: false }));
    const { user } = data;
    return apply(respond({ signedIn: true, email: user.email || undefined, firstName: firstNameOf(user) }));
  } catch {
    return respond({ signedIn: false });
  }
}
