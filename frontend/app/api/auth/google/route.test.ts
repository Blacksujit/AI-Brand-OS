import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/auth/google/route";
import { NEXT_COOKIE } from "@/app/api/_shared/authServer";

process.env.SUPABASE_URL = "https://ref.supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-test-key";

const start = (query = "") => GET(new NextRequest(`https://example.test/api/auth/google${query}`));

test("anyone can start Google sign-in: no access code is needed (spec 035 D1)", async () => {
  const response = await start();
  const location = response.headers.get("location") ?? "";
  assert.equal(response.status, 307);
  assert.ok(location.startsWith("https://ref.supabase.test/auth/v1/authorize"), location);
  assert.ok(location.includes(encodeURIComponent("https://example.test/auth/callback")), location);
});

test("Google always asks which account, so signing out and in again can switch (spec 038)", async () => {
  const location = new URL((await start()).headers.get("location") ?? "");
  assert.equal(location.searchParams.get("prompt"), "select_account");
});

test("a listed return path is kept in a short httpOnly cookie for the callback", async () => {
  const cookie = (await start("?next=/try")).cookies.get(NEXT_COOKIE);
  assert.equal(cookie?.value, "/try");
  assert.equal(cookie?.httpOnly, true);
  assert.ok((cookie?.maxAge ?? 0) > 0 && (cookie?.maxAge ?? 0) <= 15 * 60);
});

test("any other return path is dropped, so sign-in can never send someone off-site", async () => {
  for (const next of ["https://evil.test", "//evil.test", "/try/../admin", "/TRY"]) {
    const response = await start(`?next=${encodeURIComponent(next)}`);
    assert.equal(response.cookies.get(NEXT_COOKIE), undefined, next);
  }
});

test("without sign-in configured it says so instead of starting a broken round trip", async () => {
  const saved = process.env.SUPABASE_ANON_KEY;
  delete process.env.SUPABASE_ANON_KEY;
  try {
    const response = await start();
    assert.equal(response.headers.get("location"), "https://example.test/login?problem=unavailable");
  } finally {
    process.env.SUPABASE_ANON_KEY = saved;
  }
});
