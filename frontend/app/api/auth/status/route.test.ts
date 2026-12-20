// Run: node --import ./test/alias.mjs --test app/api/auth/status/route.test.ts
// The status route through its real handler; only Supabase's user endpoint is faked.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { SUPABASE_TEST_URL, sessionCookie, signedIn, type FakeProfiles } from "../../../../test/fakeSupabase.ts";

process.env.SUPABASE_URL = SUPABASE_TEST_URL;
process.env.SUPABASE_ANON_KEY = "anon-test-key";

const { GET } = await import("./route.ts");

const PROFILES: FakeProfiles = {
  full: { email: "asha.rao@example.test", user_metadata: { full_name: "  Asha  Rao ", name: "Ignored" } },
  named: { email: "r@example.test", user_metadata: { name: "Ravi" } },
  bare: { email: "meera_k99@example.test", user_metadata: {} },
  long: { email: "x@example.test", user_metadata: { full_name: "A".repeat(200) } },
  odd: { email: "123@example.test", user_metadata: { full_name: 42 } },
};

const realFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = signedIn(async () => new Response("unexpected", { status: 500 }), PROFILES);
});
after(() => {
  globalThis.fetch = realFetch;
});

async function status(cookie?: string) {
  const response = await GET(new NextRequest("https://example.test/api/auth/status", { headers: cookie ? { cookie } : {} }));
  return { response, body: (await response.json()) as Record<string, unknown> };
}

test("signed out or forged: only signedIn false, nothing about anyone", async () => {
  assert.deepEqual((await status()).body, { signedIn: false });
  assert.deepEqual((await status(sessionCookie("full", "forged"))).body, { signedIn: false });
});

test("signed in: email and the first word of the account name, never cached", async () => {
  const { response, body } = await status(sessionCookie("full"));
  assert.deepEqual(body, { signedIn: true, email: "asha.rao@example.test", firstName: "Asha" });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await status(sessionCookie("named"))).body.firstName, "Ravi");
});

test("no usable name: the first part of the email, tidied", async () => {
  assert.equal((await status(sessionCookie("bare"))).body.firstName, "Meera");
  assert.equal((await status(sessionCookie("odd"))).body.firstName, undefined);
  assert.equal((await status(sessionCookie("long"))).body.firstName, "A".repeat(40));
});
