/**
 * Where /auth/callback sends someone after a successful sign-in.
 * Netlify copies the request's query onto a redirect whose target has none, so a bare /account
 * would arrive as /account?code=<one-time code> (in history and Referer). A query of our own stops that.
 */
export function afterSignInUrl(origin: string, next: ReturnPath | null = null): URL {
  const url = new URL(next ?? "/home", origin);
  url.searchParams.set("signed_in", "1");
  return url;
}

const RETURN_PATHS = ["/try", "/brief", "/home", "/write", "/facts", "/facts?add=1", "/account"] as const;
export type ReturnPath = (typeof RETURN_PATHS)[number];

/** Where to come back to after Google, only from a fixed list so it can never send someone to another site. */
export function safeNextPath(raw: string | null | undefined): ReturnPath | null {
  return RETURN_PATHS.find((path) => path === raw) ?? null;
}

/** The link that starts Google sign-in and comes back to `next` afterwards. */
export function googleSignInHref(next: ReturnPath | null): string {
  return next ? `/api/auth/google?next=${encodeURIComponent(next)}` : "/api/auth/google";
}

/** Where signing out lands: the editor works without an account, so the visitor keeps going. */
export const AFTER_SIGN_OUT_PATH = "/try";
