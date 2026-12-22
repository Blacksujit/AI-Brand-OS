/**
 * Display hint only: does this browser hold a Supabase session cookie? Lets the header pick
 * "Account" or "Sign in" without a network call on every page. It is not proof of a session:
 * /account and the sync routes verify the token with Supabase before showing or touching anything.
 * @supabase/ssr names the cookie sb-<project>-auth-token, split into .0, .1 ... when large.
 */
const SESSION_COOKIE = /^sb-[a-z0-9]+-auth-token(\.\d+)?$/;

export function isSessionCookie(name: string): boolean {
  return SESSION_COOKIE.test(name);
}

export function looksSignedIn(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((pair) => {
    const at = pair.indexOf("=");
    if (at < 0) return false;
    return isSessionCookie(pair.slice(0, at).trim()) && pair.slice(at + 1).trim() !== "";
  });
}
