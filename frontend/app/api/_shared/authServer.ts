import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

export const SIGNIN_COOKIE = "ps_signin";
export const SIGNIN_COOKIE_MAX_AGE_SECONDS = 15 * 60;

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
    apply: (response: NextResponse): NextResponse => {
      for (const { name, value, options } of pending) response.cookies.set(name, value, options);
      return response;
    },
  };
}
