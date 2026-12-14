import assert from "node:assert/strict";
import { test } from "node:test";
import { SupabaseWaitlistStore, WaitlistStoreError, createWaitlistStore, waitlistTable } from "@/lib/waitlist/store";

const KEY = "service-role-secret";
const make = (fetchImpl: typeof fetch) =>
  new SupabaseWaitlistStore({ url: "https://p.supabase.co/", serviceKey: KEY, table: "waitlist_signups", timeoutMs: 50, fetch: fetchImpl });

test("add posts the row with the ignore-duplicates preference and the key in headers only", async () => {
  let seen: { url: string; init: RequestInit } | undefined;
  await make((async (url: string, init: RequestInit) => {
    seen = { url, init };
    return new Response(null, { status: 201 });
  }) as unknown as typeof fetch).add({ email: "a@x.com", note: null });
  assert.equal(seen?.url, "https://p.supabase.co/rest/v1/waitlist_signups?on_conflict=email");
  const headers = seen?.init.headers as Record<string, string>;
  assert.equal(headers.prefer, "resolution=ignore-duplicates,return=minimal");
  assert.equal(headers.authorization, `Bearer ${KEY}`);
  assert.equal(seen?.init.body, JSON.stringify({ email: "a@x.com", note: null }));
  assert.ok(!String(seen?.url).includes(KEY));
});

test("a source is sent only when there is one", async () => {
  const bodies: unknown[] = [];
  const store = make((async (_u: string, init: RequestInit) => {
    bodies.push(init.body);
    return new Response(null, { status: 201 });
  }) as unknown as typeof fetch);
  await store.add({ email: "a@x.com", note: null, source: "li-post-1" });
  assert.equal(bodies[0], JSON.stringify({ email: "a@x.com", note: null, source: "li-post-1" }));
});

test("a non-2xx answer throws our own error without the email or key in its message", async () => {
  const store = make((async () => new Response(`{"message":"a@x.com ${KEY}"}`, { status: 401 })) as unknown as typeof fetch);
  await assert.rejects(store.add({ email: "a@x.com", note: null }), (error: unknown) => {
    assert.ok(error instanceof WaitlistStoreError);
    assert.ok(!error.message.includes("a@x.com") && !error.message.includes(KEY));
    assert.match(error.message, /401/);
    return true;
  });
});

test("a network failure and a timeout both become WaitlistStoreError", async () => {
  const down = make((async () => { throw new Error(`connect ECONNREFUSED ${KEY}`); }) as unknown as typeof fetch);
  await assert.rejects(down.add({ email: "a@x.com", note: null }), (e: unknown) => e instanceof WaitlistStoreError && !e.message.includes(KEY));
  const slow = make(((_: string, init: RequestInit) => new Promise((_, reject) => {
    init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  })) as unknown as typeof fetch);
  // AbortSignal.timeout's timer does not keep Node alive and this fake fetch holds no socket, so on a quiet CI runner
  // the loop would exit before it fires. A real fetch keeps the loop alive; this stands in for it.
  const keepAlive = setTimeout(() => {}, 2_000);
  try {
    await assert.rejects(slow.add({ email: "a@x.com", note: null }), /timed out/);
  } finally {
    clearTimeout(keepAlive);
  }
});

test("createWaitlistStore is null unless both settings are set", () => {
  assert.equal(createWaitlistStore({}, "production"), null);
  assert.equal(createWaitlistStore({ SUPABASE_URL: "https://p.supabase.co" }, "production"), null);
  assert.equal(createWaitlistStore({ SUPABASE_URL: "https://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "  " }, "production"), null);
  assert.ok(createWaitlistStore({ SUPABASE_URL: "https://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: KEY }, "production"));
});

test("production writes to the real list; staging, and anything not production, to its own table", async () => {
  assert.equal(waitlistTable("production"), "waitlist_signups");
  assert.equal(waitlistTable("staging"), "waitlist_signups_staging");
  const urls: string[] = [];
  const fetchImpl = (async (url: string) => {
    urls.push(url);
    return new Response(null, { status: 201 });
  }) as unknown as typeof fetch;
  const env = { SUPABASE_URL: "https://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: KEY };
  await createWaitlistStore(env, "production", fetchImpl)?.add({ email: "a@x.com", note: null });
  await createWaitlistStore(env, "staging", fetchImpl)?.add({ email: "a@x.com", note: null });
  assert.deepEqual(urls, [
    "https://p.supabase.co/rest/v1/waitlist_signups?on_conflict=email",
    "https://p.supabase.co/rest/v1/waitlist_signups_staging?on_conflict=email",
  ]);
});
