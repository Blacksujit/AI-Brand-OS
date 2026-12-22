import assert from "node:assert/strict";
import { test } from "node:test";
import { HOME_DRAFT_STORAGE_KEY as KEY, keepDraft, readKeptDraft } from "@/lib/flow/keptDraft";
import type { KeyValueStore } from "@/lib/flow/persist";

function memoryStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

test("a draft comes back as typed, for that person only", () => {
  const store = memoryStore();
  keepDraft(store, `${KEY}:p-1`, "Closed the books in 4 days.\n");
  assert.equal(readKeptDraft(store, `${KEY}:p-1`), "Closed the books in 4 days.\n");
  assert.equal(readKeptDraft(store, KEY), "");
});

test("clearing the box leaves nothing behind", () => {
  const store = memoryStore();
  keepDraft(store, KEY, "A draft.");
  keepDraft(store, KEY, " \n");
  assert.equal(store.map.size, 0);
});

test("no store, or one that refuses, never throws", () => {
  const refuse = (): never => {
    throw new Error("SecurityError");
  };
  const store: KeyValueStore = { getItem: refuse, setItem: refuse, removeItem: refuse };
  for (const each of [store, null]) {
    keepDraft(each, KEY, "A draft.");
    keepDraft(each, KEY, "");
    assert.equal(readKeptDraft(each, KEY), "");
  }
});
