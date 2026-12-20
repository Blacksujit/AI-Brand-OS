/**
 * Log lines for sign-in failures. They carry only fixed-shape fields (an error code, an HTTP status,
 * whether the PKCE verifier cookie came back) and never the one-time code, tokens or error messages.
 */

const ERROR_CODE = /^[a-z0-9_]{1,64}$/;

export function exchangeFailureLog(error: { code?: unknown; status?: unknown }, verifierCookie: boolean): string {
  const code = typeof error.code === "string" && ERROR_CODE.test(error.code) ? error.code : "unknown";
  const status = Number.isInteger(error.status) ? String(error.status) : "none";
  return `[signin] exchange failed code=${code} status=${status} verifier=${verifierCookie ? "present" : "missing"}`;
}

/** @supabase/ssr stores the PKCE verifier as `<storageKey>-code-verifier` (storageKey is sb-<project>-auth-token). */
export function hasCodeVerifierCookie(cookieNames: readonly string[]): boolean {
  return cookieNames.some((name) => name.endsWith("-code-verifier"));
}
