/**
 * Where /auth/callback sends someone after a successful sign-in.
 * Netlify copies the request's query onto a redirect whose target has none, so a bare /account
 * would arrive as /account?code=<one-time code> (in history and Referer). A query of our own stops that.
 */
export function afterSignInUrl(origin: string): URL {
  return new URL("/account?signed_in=1", origin);
}

/** Where signing out lands: the editor works without an account, so the visitor keeps going. */
export const AFTER_SIGN_OUT_PATH = "/try";
