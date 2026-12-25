import assert from "node:assert/strict";
import { test } from "node:test";
import { replacedBy, startsWithPasteBox, waitingDraft } from "@/features/home/waitingDraft";
import { saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import { INITIAL_FLOW_STATE } from "@/lib/flow/reducer";

function memory(): KeyValueStore {
  const kept = new Map<string, string>();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v), removeItem: (k) => void kept.delete(k) };
}
const item = (id: string) => ({ id, quote: "q", ask: "What changed?" });

test("nothing waits in an empty tab, without storage, or after a finished post", () => {
  assert.equal(waitingDraft(null, "f", "d"), null);
  const store = memory();
  assert.equal(waitingDraft(store, "f", "d"), null);
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "post", post: "Done." }, "f");
  assert.equal(waitingDraft(store, "f", "d"), null);
});

test("text on the desk leads back to the desk", () => {
  const store = memory();
  store.setItem("d", "A client left in March.\nMore.");
  assert.deepEqual(waitingDraft(store, "f", "d"), { start: "A client left in March.", questions: null, href: "/write" });
});

test("work in the editor wins over the desk and counts the questions left", () => {
  const store = memory();
  store.setItem("d", "Desk text");
  const questions = { fallback: false, items: [item("a"), item("b"), item("c")] };
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "question", post: "A client left.", questions, questionIndex: 2 }, "f");
  assert.deepEqual(waitingDraft(store, "f", "d"), { start: "A client left.", questions: 1, href: "/try" });
});

test("starting a post names the half-done one it would replace", () => {
  const store = memory();
  assert.equal(replacedBy(null, "f", "New."), null);
  assert.equal(replacedBy(store, "f", "New."), null);
  for (const step of ["draft", "marked", "question"] as const) {
    saveFlow(store, { ...INITIAL_FLOW_STATE, step, post: "A client left.\nMore." }, "f");
    assert.equal(replacedBy(store, "f", "New."), "A client left.", step);
  }
});

test("the same text again loses nothing, unless questions were answered; a finished post is never in the way", () => {
  const store = memory();
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "marked", post: "A client left." }, "f");
  assert.equal(replacedBy(store, "f", " A client left. "), null);
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "question", post: "A client left.", answers: { a: "In March" } }, "f");
  assert.equal(replacedBy(store, "f", "A client left."), "A client left.");
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "post", post: "A client left." }, "f");
  assert.equal(replacedBy(store, "f", "New."), null);
});

// 2026-12-25: a draft marked on /try, then "Sign in" in the header, came back to an empty paste box on /home.
test("a new account with a draft in the editor is led back to it, not to an empty paste box", () => {
  const store = memory();
  const waits = () => waitingDraft(store, "f", "d");
  assert.equal(startsWithPasteBox(0, 0, waits()), true);
  store.setItem("d", "Typed in the paste box itself");
  assert.equal(startsWithPasteBox(0, 0, waits()), true);
  for (const step of ["draft", "marked", "question"] as const) {
    saveFlow(store, { ...INITIAL_FLOW_STATE, step, post: "A client left." }, "f");
    assert.equal(startsWithPasteBox(0, 0, waits()), false, step);
  }
});

test("someone with a post or a fact never gets the first-visit paste box", () => {
  assert.equal(startsWithPasteBox(1, 0, null), false);
  assert.equal(startsWithPasteBox(0, 1, null), false);
});
