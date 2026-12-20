// Run: node --test lib/storage/local.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { LocalJsonStore, type KeyValueStorage } from "./local.ts";

class FakeStorage implements KeyValueStorage {
  readonly data = new Map<string, string>();
  failWrites = false;
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("QuotaExceededError");
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const parseCount = (raw: unknown): { count: number } | null =>
  typeof raw === "object" && raw !== null && typeof (raw as { count?: unknown }).count === "number"
    ? { count: (raw as { count: number }).count }
    : null;

test("save then load returns the value", () => {
  const store = new LocalJsonStore(new FakeStorage(), "k", parseCount);
  assert.equal(store.save({ count: 3 }), true);
  assert.deepEqual(store.load(), { count: 3 });
});

test("missing, corrupt or invalid data loads as null", () => {
  const storage = new FakeStorage();
  const store = new LocalJsonStore(storage, "k", parseCount);
  assert.equal(store.load(), null);
  storage.data.set("k", "{not json");
  assert.equal(store.load(), null);
  storage.data.set("k", JSON.stringify({ count: "3" }));
  assert.equal(store.load(), null);
});

test("clear removes the value", () => {
  const store = new LocalJsonStore(new FakeStorage(), "k", parseCount);
  store.save({ count: 1 });
  store.clear();
  assert.equal(store.load(), null);
});

test("a failed write reports false instead of throwing", () => {
  const storage = new FakeStorage();
  storage.failWrites = true;
  assert.equal(new LocalJsonStore(storage, "k", parseCount).save({ count: 1 }), false);
});

test("onSaved runs after a successful save, and not after a refused one", () => {
  const storage = new FakeStorage();
  const seen: string[] = [];
  const store = new LocalJsonStore(storage, "k", parseCount, (key) => seen.push(key));
  store.save({ count: 1 });
  assert.deepEqual(seen, ["k"]);
  storage.failWrites = true;
  store.save({ count: 2 });
  assert.deepEqual(seen, ["k"]);
});

test("a throwing onSaved does not turn a good save into a failure", () => {
  const store = new LocalJsonStore(new FakeStorage(), "k", parseCount, () => {
    throw new Error("listener broke");
  });
  assert.equal(store.save({ count: 1 }), true);
});

test("onSaved also runs after clear, so sync can delete the server copy", () => {
  const seen: string[] = [];
  const store = new LocalJsonStore(new FakeStorage(), "k", parseCount, (key) => seen.push(key));
  store.clear();
  assert.deepEqual(seen, ["k"]);
});
