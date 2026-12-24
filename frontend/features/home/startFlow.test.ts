import assert from "node:assert/strict";
import { test } from "node:test";
import { replacedBy, waitingDraft } from "@/features/home/waitingDraft";
import { flowReducer, INITIAL_FLOW_STATE } from "@/lib/flow/reducer";
import { restoreFlow, saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import { canWriteNow, reachableStep, wordsToGo } from "@/lib/flow/steps";
import type { FlowAction, FlowState } from "@/lib/flow/types";

function memory(): KeyValueStore {
  const kept = new Map<string, string>();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v), removeItem: (k) => void kept.delete(k) };
}
const run = (actions: FlowAction[], from: FlowState = INITIAL_FLOW_STATE): FlowState => actions.reduce(flowReducer, from);
const FIXED = { type: "started", start: "fixed" } as const;
const TOLD = { type: "answer", id: "fixed-1", answer: "Closing the books took 9 days." } as const;

test("a card opens its first question and keeps a typed draft", () => {
  const state = run([{ type: "edit", post: "My draft." }, FIXED]);
  assert.deepEqual([state.step, state.questionIndex, state.questions?.start, state.roastedPost, state.post], ["question", 0, "fixed", "", "My draft."]);
});

test("looking at another card and coming back keeps the answers", () => {
  const state = run([FIXED, TOLD, { type: "goTo", step: "home" }, { type: "started", start: "learned" }, FIXED]);
  assert.equal(state.answers["fixed-1"], TOLD.answer);
});

test("a card's post waits for enough words", () => {
  const few = run([FIXED, TOLD]);
  assert.deepEqual([wordsToGo(few), canWriteNow(few)], [4, false]);
  assert.equal(canWriteNow(run([{ type: "answer", id: "fixed-2", answer: "One shared checklist, that was all." }], few)), true);
});

test("card work survives a reload, also from the first screen; a damaged card does not", () => {
  const store = memory();
  saveFlow(store, run([FIXED, TOLD, { type: "goTo", step: "home" }]), "f");
  assert.equal(restoreFlow(store, "f")?.answers["fixed-1"], TOLD.answer);
  store.setItem("f", String(store.getItem("f")).replace('"start":"fixed"', '"start":"nope"'));
  assert.equal(restoreFlow(store, "f"), null);
});

test("Home offers a half-told card, and starting another post names it", () => {
  const store = memory();
  saveFlow(store, run([FIXED]), "f");
  assert.equal(replacedBy(store, "f", "New."), null);
  saveFlow(store, run([FIXED, TOLD, { type: "next" }]), "f");
  assert.deepEqual(waitingDraft(store, "f", "d"), { start: TOLD.answer, questions: 2, href: "/try" });
  assert.equal(replacedBy(store, "f", "New."), TOLD.answer);
});

test("a draft left by going back to the cards still counts as half done", () => {
  const store = memory();
  saveFlow(store, run([{ type: "edit", post: "A client left." }, { type: "goTo", step: "home" }]), "f");
  assert.equal(replacedBy(store, "f", "New."), "A client left.");
});

test("After needs a finished post", () => {
  assert.equal(reachableStep(run([FIXED]), "after").step, "question");
  assert.equal(reachableStep(INITIAL_FLOW_STATE, "after").step, "draft");
});
