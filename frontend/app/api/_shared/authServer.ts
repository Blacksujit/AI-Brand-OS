import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

/** Where to land after Google: one of safeNextPath's paths, held across the round trip. */
export const NEXT_COOKIE = "ps_next";
export const NEXT_COOKIE_MAX_AGE_SECONDS = 15 * 60;

export interface AuthEnv {
  url: string;
  anonKey: string;
}

/** Null when sign-in is not configured here, so the routes answer "unavailable" instead of crashing. */
export function authEnv(env: NodeJS.ProcessEnv = process.env): AuthEnv | null {
  const url = env.SUPABASE_URL?.trim();
  const anonKey = env.SUPABASE_ANON_KEY?.trim();
  return url && anonKey ? { url, anonKey } : null;
}

type CookieToSet = { name: string; value: string; options: Parameters<NextResponse["cookies"]["set"]>[2] };

/**
 * A Supabase client that reads the session from the request and collects any cookies it wants set.
 * Call `apply(response)` on whatever response is sent, or the session and the PKCE verifier are lost.
 */
export function supabaseFor(request: NextRequest, { url, anonKey }: AuthEnv) {
  const pending: CookieToSet[] = [];
  const client = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        pending.push(...cookies);
      },
    },
  });
  return {
    client,
    apply: <T extends NextResponse>(response: T): T => {
      for (const { name, value, options } of pending) response.cookies.set(name, value, options);
      return response;
    },
  };
}

export type AuthSession = ReturnType<typeof supabaseFor>;

/** The account id Supabase vouches for, or null when signed out or the token is refused. */
export async function verifiedUserId(session: AuthSession): Promise<string | null> {
  const { data, error } = await session.client.auth.getUser();
  return error || !data.user?.id ? null : data.user.id;
}

/** Email of the signed-in user for a server-rendered page, or null. Verifies the token with Supabase, not just the cookie. */
export async function signedInEmail(env: AuthEnv | null = authEnv()): Promise<string | null> {
  if (!env) return null;
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const client = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: () => {
        // Server components cannot set cookies; refreshed sessions are written by the routes.
      },
    },
  });
  const { data, error } = await client.auth.getUser();
  return error || !data.user?.email ? null : data.user.email;
}
