import assert from "node:assert/strict";
import { test } from "node:test";
import { BODY_MAX_BYTES } from "@/lib/sync/blob";
import { handleSync, MAX_PEOPLE, type SyncDeps, type SyncRequest } from "@/lib/sync/handler";
import { SyncStoreError, type BlobStore, type PutResult, type StoredBlob } from "@/lib/sync/store";

class FakeStore implements BlobStore {
  rows = new Map<string, StoredBlob>();
  puts: Array<{ personId: string; kind: string; version: number | null }> = [];
  deleted = 0;
  deletedPeople: Array<{ personId: string; kind: string | undefined }> = [];
  failWith: Error | null = null;
  putResult: PutResult | null = null;
  private check() {
    if (this.failWith) throw this.failWith;
  }
  async get(personId: string, kind: string) {
    this.check();
    return this.rows.get(`${personId}/${kind}`) ?? null;
  }
  async personIds() {
    this.check();
    return [...new Set([...this.rows.keys()].map((key) => key.split("/")[0]!))];
  }
  async put(personId: string, kind: string, body: unknown, expectedVersion: number | null): Promise<PutResult> {
    this.check();
    this.puts.push({ personId, kind, version: expectedVersion });
    if (this.putResult) return this.putResult;
    this.rows.set(`${personId}/${kind}`, { body: body as Record<string, unknown>, version: (expectedVersion ?? 0) + 1, updatedAt: "t" });
    return { ok: true, version: (expectedVersion ?? 0) + 1 };
  }
  async deletePerson(personId: string, kind?: string) {
    this.check();
    this.deletedPeople.push({ personId, kind });
    for (const key of [...this.rows.keys()]) if (key.startsWith(`${personId}/`) && (!kind || key.endsWith(`/${kind}`))) this.rows.delete(key);
  }
  async deleteAll() {
    this.check();
    this.deleted += 1;
    this.rows.clear();
  }
}

function setup(over: Partial<SyncDeps> = {}) {
  const store = new FakeStore();
  const allowed: string[] = [];
  const logs: string[] = [];
  const deps: SyncDeps = {
    userId: "user-1",
    store,
    allow: async (id) => (allowed.push(id), true),
    log: (line) => logs.push(line),
    ...over,
  };
  return { store, deps, allowed, logs };
}
const put = (person: string | null, body: unknown, kind: string | null = "vault"): SyncRequest => ({ method: "PUT", kind, person, rawBody: typeof body === "string" ? body : JSON.stringify(body) });
const get = (person: string | null, kind: string | null = "vault"): SyncRequest => ({ method: "GET", kind, person, rawBody: "" });

test("no signed-in user is 401 and touches nothing", async () => {
  const { store, deps } = setup({ userId: null });
  const result = await handleSync(get("me"), deps);
  assert.equal(result.status, 401);
  assert.equal(store.puts.length + store.deleted, 0);
});

test("over the daily allowance is 429 before the store is read", async () => {
  const { store, deps } = setup({ allow: async () => false });
  store.failWith = new Error("must not be reached");
  assert.equal((await handleSync(get("me"), deps)).status, 429);
});

test("the allowance is counted per user id", async () => {
  const { deps, allowed } = setup();
  await handleSync(get("me"), deps);
  assert.deepEqual(allowed, ["user-1"]);
});

test("GET with nothing stored is 200 with blob null; with a row it returns body and version", async () => {
  const { store, deps } = setup();
  assert.deepEqual((await handleSync(get("me"), deps)).body, { blob: null });
  store.rows.set("me/vault", { body: { facts: ["a"] }, version: 2, updatedAt: "t" });
  const result = await handleSync(get("me"), deps);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { blob: { body: { facts: ["a"] }, version: 2, updatedAt: "t" } });
});

test("a bad kind or person id is 400 and never reaches the store", async () => {
  const { store, deps } = setup();
  store.failWith = new Error("must not be reached");
  for (const request of [get("me", "secrets"), get("me", null), get("a&b=c"), get(null), get("A".repeat(65)), put("me&x", {}, "vault")]) {
    assert.equal((await handleSync(request, deps)).status, 400);
  }
});

test("PUT with no version creates; with a version updates that version", async () => {
  const { store, deps } = setup();
  assert.deepEqual((await handleSync(put("me", { body: { facts: [] } }), deps)).body, { version: 1 });
  assert.deepEqual((await handleSync(put("me", { version: 1, body: { facts: ["x"] } }), deps)).body, { version: 2 });
  assert.deepEqual(store.puts.map((p) => p.version), [null, 1]);
});

test("PUT problems: not JSON, no body object, bad version are 400", async () => {
  const { deps } = setup();
  for (const raw of ["{nope", "[]", JSON.stringify({ body: [] }), JSON.stringify({ body: "x" }), JSON.stringify({ version: 0, body: {} }), JSON.stringify({ version: 1.5, body: {} }), JSON.stringify({ version: "1", body: {} })]) {
    assert.equal((await handleSync(put("me", raw), deps)).status, 400, raw);
  }
});

test("a body over the size limit is 413, also when it only fits as characters", async () => {
  const { store, deps } = setup();
  store.failWith = new Error("must not be reached");
  assert.equal((await handleSync(put("me", { body: { text: "x".repeat(BODY_MAX_BYTES) } }), deps)).status, 413);
  assert.equal((await handleSync(put("me", { body: { text: "₹".repeat(BODY_MAX_BYTES / 3) } }), deps)).status, 413);
  assert.equal((await handleSync(put("me", "x".repeat(BODY_MAX_BYTES * 2)), deps)).status, 413);
});

test("a stale version is 409", async () => {
  const { store, deps } = setup();
  store.putResult = { ok: false, conflict: true };
  const result = await handleSync(put("me", { version: 3, body: {} }), deps);
  assert.equal(result.status, 409);
});

test("the 25-people cap blocks a new person, but never an existing one", async () => {
  const { store, deps } = setup();
  for (let index = 0; index < MAX_PEOPLE; index += 1) store.rows.set(`p-${index}/vault`, { body: {}, version: 1, updatedAt: "t" });
  assert.equal((await handleSync(put("p-new", { body: {} }), deps)).status, 422);
  assert.equal((await handleSync(put("p-3", { body: {} }, "voice"), deps)).status, 200, "new kind for a known person");
  assert.equal((await handleSync(put("p-3", { version: 1, body: {} }), deps)).status, 200, "update of a known person");
});

test("a store failure is 502 with a plain message, and the log has no body or id of the data", async () => {
  const { store, deps, logs } = setup();
  store.failWith = new SyncStoreError("write rejected with status 500");
  const result = await handleSync(put("me", { body: { secret: "fact" } }), deps);
  assert.equal(result.status, 502);
  assert.ok(!JSON.stringify(result.body).includes("500"));
  assert.ok(logs.length === 1 && !logs[0]!.includes("fact"));
});

test("DELETE removes everything of this user", async () => {
  const { store, deps } = setup();
  store.rows.set("me/vault", { body: {}, version: 1, updatedAt: "t" });
  const result = await handleSync({ method: "DELETE", kind: null, person: null, rawBody: "" }, deps);
  assert.equal(result.status, 200);
  assert.equal(store.deleted, 1);
});

const del = (person: string | null, kind: string | null = null): SyncRequest => ({ method: "DELETE", kind, person, rawBody: "" });

test("DELETE with a person removes only that person, every kind", async () => {
  const { store, deps } = setup();
  store.rows.set("p-1/vault", { body: {}, version: 1, updatedAt: "t" });
  store.rows.set("p-1/voice", { body: {}, version: 1, updatedAt: "t" });
  store.rows.set("me/vault", { body: {}, version: 1, updatedAt: "t" });
  assert.equal((await handleSync(del("p-1"), deps)).status, 200);
  assert.equal(store.deleted, 0);
  assert.deepEqual(store.deletedPeople, [{ personId: "p-1", kind: undefined }]);
  assert.deepEqual([...store.rows.keys()], ["me/vault"]);
});

test("DELETE with a person and a kind removes that one kind", async () => {
  const { store, deps } = setup();
  store.rows.set("p-1/vault", { body: {}, version: 1, updatedAt: "t" });
  store.rows.set("p-1/voice", { body: {}, version: 1, updatedAt: "t" });
  assert.equal((await handleSync(del("p-1", "voice"), deps)).status, 200);
  assert.deepEqual(store.deletedPeople, [{ personId: "p-1", kind: "voice" }]);
  assert.deepEqual([...store.rows.keys()], ["p-1/vault"]);
});

test("DELETE with a bad person or kind is 400 and never falls back to deleting everything", async () => {
  const { store, deps } = setup();
  store.rows.set("me/vault", { body: {}, version: 1, updatedAt: "t" });
  for (const request of [del("../x"), del("A B"), del("p-1", "nope"), del("", null), del(null, "vault")]) {
    assert.equal((await handleSync(request, deps)).status, 400, JSON.stringify(request));
  }
  assert.equal(store.deleted + store.deletedPeople.length, 0);
  assert.equal(store.rows.size, 1);
});

test("signed-out DELETE with a person is 401 and deletes nothing", async () => {
  const { store, deps } = setup({ userId: null });
  assert.equal((await handleSync(del("p-1"), deps)).status, 401);
  assert.equal(store.deletedPeople.length, 0);
});
