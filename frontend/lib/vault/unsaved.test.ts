import assert from "node:assert/strict";
import { test } from "node:test";
import type { KeyValueStore } from "@/lib/flow/persist";
import { keepUnsaved, NEW_FACT, readUnsaved } from "@/lib/vault/unsaved";
import { VAULT_LIMITS } from "@/lib/vault/vault";

function memory(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
}

test("a new fact and an open edit are kept side by side, and blank text removes only its own", () => {
  const store = memory();
  keepUnsaved(store, "k", NEW_FACT, "Closed in 4 days");
  keepUnsaved(store, "k", "a1", "Won Acme");
  assert.equal(readUnsaved(store, "k", NEW_FACT), "Closed in 4 days");
  keepUnsaved(store, "k", NEW_FACT, " ");
  assert.equal(readUnsaved(store, "k", NEW_FACT), "");
  assert.equal(readUnsaved(store, "k", "a1"), "Won Acme");
  keepUnsaved(store, "k", "a1", "");
  assert.equal(store.map.size, 0);
});

test("damaged storage reads as nothing and is written over", () => {
  const store = memory();
  for (const bad of ["{", "[1]", "null", '{"a1":3}']) {
    store.map.set("k", bad);
    assert.equal(readUnsaved(store, "k", "a1"), "", bad);
    keepUnsaved(store, "k", "a1", "Won Acme");
    assert.equal(readUnsaved(store, "k", "a1"), "Won Acme", bad);
  }
  store.map.set("k", JSON.stringify({ a1: "x".repeat(5000) }));
  assert.equal(readUnsaved(store, "k", "a1").length, VAULT_LIMITS.textMax);
});

test("no storage, or one that refuses, never throws", () => {
  const refuse = (): never => {
    throw new Error("QuotaExceededError");
  };
  for (const store of [null, { getItem: refuse, setItem: refuse, removeItem: refuse }]) {
    keepUnsaved(store, "k", "a1", "Won Acme");
    assert.equal(readUnsaved(store, "k", "a1"), "");
  }
});
