// The logout route through its real handler; only Supabase's network is faked.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { SUPABASE_TEST_URL, sessionCookie } from "../../../../test/fakeSupabase.ts";

process.env.SUPABASE_URL = SUPABASE_TEST_URL;
process.env.SUPABASE_ANON_KEY = "anon-test-key";

const { POST } = await import("./route.ts");

const realFetch = globalThis.fetch;
after(() => {
  globalThis.fetch = realFetch;
});

async function signOut(supabase: typeof fetch, cookie: string) {
  globalThis.fetch = supabase;
  return POST(new NextRequest("https://example.test/api/auth/logout", { method: "POST", headers: { cookie } }));
}

const NAME = "sb-ref-auth-token";
const cases: [string, typeof fetch][] = [
  ["Supabase ends the session", async () => new Response(null, { status: 204 })],
  ["Supabase answers 500", async () => Response.json({ msg: "down" }, { status: 500 })],
  ["Supabase cannot be reached", async () => Promise.reject(new TypeError("fetch failed"))],
];

for (const [name, supabase] of cases) {
  test(`signing out clears the session cookie: ${name}`, async () => {
    const response = await signOut(supabase, sessionCookie("full"));
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "https://example.test/try");
    assert.equal(response.cookies.get(NAME)?.value, "");
    assert.equal(response.cookies.get(NAME)?.maxAge, 0);
  });
}

test("an unreadable or split session is cleared too, and other cookies are left alone", async () => {
  const response = await signOut(cases[1][1], `${NAME}.0=junk; ${NAME}.1=junk; theme=dark`);
  assert.equal(response.cookies.get(`${NAME}.0`)?.maxAge, 0);
  assert.equal(response.cookies.get(`${NAME}.1`)?.maxAge, 0);
  assert.equal(response.cookies.get("theme"), undefined);
});
