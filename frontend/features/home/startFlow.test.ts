import assert from "node:assert/strict";
import { test } from "node:test";
import { replacedBy, waitingDraft } from "@/features/home/waitingDraft";
import { flowReducer, INITIAL_FLOW_STATE } from "@/lib/flow/reducer";
import { restoreFlow, saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import { canWriteNow, lostByStarting, reachableStep, wordsToGo } from "@/lib/flow/steps";
import type { FixRewriteResponse } from "@/lib/fix/schema";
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

const RESULT: FixRewriteResponse = {
  post: "Closing took 9 days.", unsupported: [], sentences: [], names: [], versions: [], locked: [], remaining: 2,
  before: null, after: null, voiced: false, baseline: null, share: null, promptVersion: "start-1",
};
const WRITTEN: FlowAction[] = [FIXED, TOLD, { type: "rewriteSucceeded", result: RESULT, code: "" }];

test("the same card tapped again keeps its answers and the post", () => {
  const state = run([...WRITTEN, { type: "goTo", step: "home" }]);
  assert.equal(lostByStarting(state, "fixed"), null);
  const again = run([FIXED], state);
  assert.deepEqual([again.step, again.answers["fixed-1"], again.rewrite?.text], ["question", TOLD.answer, RESULT.post]);
});

test("another card says first what it would throw away", () => {
  assert.equal(lostByStarting(run(WRITTEN), "learned"), "post");
  assert.equal(lostByStarting(run([FIXED, TOLD]), "learned"), null);
  const questions: FlowAction = { type: "questionsSucceeded", items: [{ id: "q1", quote: "", ask: "What changed?" }], fallback: false };
  assert.equal(lostByStarting(run([questions]), "learned"), null);
  assert.equal(lostByStarting(run([questions, { type: "answer", id: "q1", answer: "4 days now." }]), "learned"), "answers");
});

test("After opens on a finished post and survives a reload", () => {
  const store = memory();
  const state = run([...WRITTEN, { type: "goTo", step: "after" }]);
  assert.equal(state.step, "after");
  saveFlow(store, state, "f");
  const saved = restoreFlow(store, "f");
  assert.ok(saved);
  assert.equal(run([{ type: "restored", saved }]).step, "after");
});

test("After needs a finished post", () => {
  assert.equal(reachableStep(run([FIXED]), "after").step, "question");
  assert.equal(reachableStep(INITIAL_FLOW_STATE, "after").step, "draft");
});
