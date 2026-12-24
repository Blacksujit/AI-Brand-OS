import assert from "node:assert/strict";
import { test } from "node:test";
import { handOffDraft } from "@/features/home/handoff";
import { FLOW_STORAGE_KEY, restoreFlow, type KeyValueStore } from "@/lib/flow/persist";
import { flowReducer, INITIAL_FLOW_STATE } from "@/lib/flow/reducer";

function memoryStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

test("a draft lands in the editor waiting to be marked, so nobody presses twice", () => {
  const store = memoryStore();
  const post = "Closed the books in 4 days this month.\nThe fix was one checklist.";
  assert.equal(handOffDraft(store, post, "plainspoke.flow:client-1"), true);

  const saved = restoreFlow(store, "plainspoke.flow:client-1");
  assert.ok(saved);
  const state = flowReducer(INITIAL_FLOW_STATE, { type: "restored", saved });
  assert.equal(state.step, "draft");
  assert.equal(state.post, post);
  assert.equal(state.markOnLoad, true);
  assert.equal(state.roast, null);
  assert.equal(state.rewrite, null);
});

test("the draft goes under the active person's key only", () => {
  const store = memoryStore();
  handOffDraft(store, "A draft.", "plainspoke.flow:client-1");
  assert.equal(store.map.has(FLOW_STORAGE_KEY), false);
});

test("a blank draft keeps nothing and replaces nothing", () => {
  const store = memoryStore();
  handOffDraft(store, "Earlier work.");
  assert.equal(handOffDraft(store, "  \n "), false);
  assert.equal(restoreFlow(store)?.post, "Earlier work.");
});

test("a store that refuses writes reports false", () => {
  const store: KeyValueStore = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
    removeItem: () => {},
  };
  assert.equal(handOffDraft(store, "A draft."), false);
});
