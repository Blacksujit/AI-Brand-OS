import assert from "node:assert/strict";
import { test } from "node:test";
import { SupabaseBlobStore, SyncStoreError } from "@/lib/sync/store";

const TOKEN = "user-jwt-secret";
const ANON = "anon-key-secret";
const UID = "7b0f2c55-6f0e-4d57-9f77-3b2f8d0c9a11";

interface Seen { url: string; init: RequestInit }
function make(respond: (seen: Seen) => Response | Promise<Response>, table = "user_blobs") {
  const calls: Seen[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const seen = { url, init };
    calls.push(seen);
    return respond(seen);
  }) as unknown as typeof fetch;
  const store = new SupabaseBlobStore({ url: "https://p.supabase.co/", anonKey: ANON, accessToken: TOKEN, userId: UID, table, timeoutMs: 50, fetch: fetchImpl });
  return { store, calls };
}
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
const headers = (seen: Seen) => seen.init.headers as Record<string, string>;

test("get asks for one person's one kind of this user with the user's token, not a service key", async () => {
  const { store, calls } = make(() => json([{ body: { facts: [] }, version: 3, updated_at: "2026-12-18T00:00:00Z" }]));
  const row = await store.get("me", "vault");
  assert.deepEqual(row, { body: { facts: [] }, version: 3, updatedAt: "2026-12-18T00:00:00Z" });
  assert.equal(calls[0]!.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}&person_id=eq.me&kind=eq.vault&select=body,version,updated_at`);
  assert.equal(headers(calls[0]!).authorization, `Bearer ${TOKEN}`);
  assert.equal(headers(calls[0]!).apikey, ANON);
});

test("get returns null when nothing is stored", async () => {
  const { store } = make(() => json([]));
  assert.equal(await store.get("me", "voice"), null);
});

test("get refuses a person id that could bend the query, before any request", async () => {
  const { store, calls } = make(() => json([]));
  await assert.rejects(store.get("me&kind=eq.voice", "vault"), SyncStoreError);
  assert.equal(calls.length, 0);
});

test("put without a version creates version 1 and a duplicate means the server already has one (conflict)", async () => {
  const created = make(() => json([{ version: 1 }], 201));
  assert.deepEqual(await created.store.put("me", "vault", { facts: [] }, null), { ok: true, version: 1 });
  const sent = JSON.parse(String(created.calls[0]!.init.body));
  assert.deepEqual(sent, { user_id: UID, person_id: "me", kind: "vault", body: { facts: [] }, version: 1 });
  assert.equal(created.calls[0]!.init.method, "POST");
  const dup = make(() => json({ code: "23505" }, 409));
  assert.deepEqual(await dup.store.put("me", "vault", { facts: [] }, null), { ok: false, conflict: true });
});

test("put with a version updates only that version, and a stale version (no row matched) is a conflict", async () => {
  const ok = make(() => json([{ version: 4 }]));
  assert.deepEqual(await ok.store.put("me", "voice", { a: 1 }, 3), { ok: true, version: 4 });
  const call = ok.calls[0]!;
  assert.equal(call.init.method, "PATCH");
  assert.equal(call.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}&person_id=eq.me&kind=eq.voice&version=eq.3`);
  assert.equal(JSON.parse(String(call.init.body)).version, 4);
  const stale = make(() => json([]));
  assert.deepEqual(await stale.store.put("me", "voice", { a: 1 }, 2), { ok: false, conflict: true });
});

test("put refuses a bad version or an oversize body before any request", async () => {
  const { store, calls } = make(() => json([]));
  await assert.rejects(store.put("me", "vault", { a: 1 }, 0), SyncStoreError);
  await assert.rejects(store.put("me", "vault", { text: "x".repeat(300_000) }, null), SyncStoreError);
  assert.equal(calls.length, 0);
});

test("deleteAll removes only this user's rows", async () => {
  const { store, calls } = make(() => new Response(null, { status: 204 }));
  await store.deleteAll();
  assert.equal(calls[0]!.init.method, "DELETE");
  assert.equal(calls[0]!.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}`);
});

test("deletePerson removes one person's rows, optionally one kind, only this user's", async () => {
  const { store, calls } = make(() => new Response(null, { status: 204 }));
  await store.deletePerson("p-1");
  await store.deletePerson("p-1", "voice");
  assert.equal(calls[0]!.init.method, "DELETE");
  assert.equal(calls[0]!.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}&person_id=eq.p-1`);
  assert.equal(calls[1]!.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}&person_id=eq.p-1&kind=eq.voice`);
});

test("deletePerson refuses an unusable person or kind before any request", async () => {
  const { store, calls } = make(() => new Response(null, { status: 204 }));
  await assert.rejects(store.deletePerson("a&user_id=neq.x"), SyncStoreError);
  await assert.rejects(store.deletePerson("p-1", "nope" as never), SyncStoreError);
  assert.equal(calls.length, 0);
});

test("staging reads and writes its own table", async () => {
  const { store, calls } = make(() => json([]), "user_blobs_staging");
  await store.get("me", "vault");
  assert.ok(calls[0]!.url.includes("/rest/v1/user_blobs_staging?"));
});

test("errors carry our words only: never a token, a key or the response body", async () => {
  const failures: Array<(() => Response | Promise<Response>) | "hang"> = [
    () => json({ message: `bad ${TOKEN} ${ANON}` }, 401),
    () => { throw new Error(`network down ${TOKEN}`); },
    "hang",
  ];
  for (const failure of failures) {
    const { store } = make(
      failure === "hang"
        ? (seen) => new Promise<Response>((_, reject) => {
            const signal = seen.init.signal as AbortSignal;
            // AbortSignal.timeout's timer is unref'd; keep the loop alive until it fires.
            const keepAlive = setTimeout(() => {}, 5000);
            signal.addEventListener("abort", () => { clearTimeout(keepAlive); reject(signal.reason); });
          })
        : failure,
    );
    await assert.rejects(store.get("me", "vault"), (error: unknown) => {
      assert.ok(error instanceof SyncStoreError);
      assert.ok(!error.message.includes(TOKEN) && !error.message.includes(ANON));
      return true;
    });
  }
});

test("personIds lists this user's distinct people and asks for nothing else", async () => {
  const { store, calls } = make(() => json([{ person_id: "me" }, { person_id: "me" }, { person_id: "p-1" }]));
  assert.deepEqual(await store.personIds(), ["me", "p-1"]);
  assert.equal(calls[0]!.url, `https://p.supabase.co/rest/v1/user_blobs?user_id=eq.${UID}&select=person_id&limit=200`);
  assert.equal(headers(calls[0]!).authorization, `Bearer ${TOKEN}`);
});

test("personIds refuses an unexpected row instead of guessing", async () => {
  const { store } = make(() => json([{ nope: 1 }]));
  await assert.rejects(store.personIds(), SyncStoreError);
});
