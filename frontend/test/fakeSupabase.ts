// A fake Supabase user endpoint and the session cookie @supabase/ssr reads, for route tests.
// A token "user-<id>" belongs to user <id>; any other token is refused like a forged one.

export const SUPABASE_TEST_URL = "https://ref.supabase.test";
const USER_URL = `${SUPABASE_TEST_URL}/auth/v1/user`;

/** Extra user fields per id (email, user_metadata), returned by the fake user endpoint. */
export type FakeProfiles = Record<string, Record<string, unknown>>;

/** The fake network: Supabase's user endpoint, then whatever the test gives `rest`. */
export function signedIn(rest: typeof fetch, profiles: FakeProfiles = {}): typeof fetch {
  return async (input, init) => {
    if (!String(input).startsWith(USER_URL)) return rest(input, init);
    const token = new Headers(init?.headers).get("authorization")?.replace(/^Bearer /, "") ?? "";
    if (!token.startsWith("user-")) return Response.json({ msg: "invalid JWT" }, { status: 401 });
    const id = token.slice(5);
    return Response.json({
      id,
      aud: "authenticated",
      role: "authenticated",
      email: `${token}@example.test`,
      user_metadata: {},
      ...profiles[id],
    });
  };
}

/** The session cookie @supabase/ssr reads (base64url form). `token` is what Supabase is asked to check. */
export function sessionCookie(user: string, token = `user-${user}`): string {
  const session = {
    access_token: token,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: user, aud: "authenticated", role: "authenticated", email: `user-${user}@example.test` },
  };
  return `sb-ref-auth-token=base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
}
