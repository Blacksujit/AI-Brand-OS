// Run: node --import ./test/alias.mjs --test lib/flow/steps.test.ts
// One step per screen (spec 007, plan ADR-001, ADR-002, ADR-004).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import { flowReducer, INITIAL_FLOW_STATE } from "./reducer.ts";
import { canWriteNow, reachableStep } from "./steps.ts";
import type { FlowAction, FlowState } from "./types.ts";

const ROAST = { score: 71 } as unknown as RoastResponse;
const QUESTIONS: FixQuestion[] = [
  { id: "q1", quote: "seamless performance", ask: "What was slow?" },
  { id: "q2", quote: "cutting-edge insights", ask: "What did you find?" },
  { id: "q3", quote: "delivering value", ask: "What were you hired to do?" },
];
const RESULT = { post: "A furniture store hired me.", locked: [] } as unknown as FixRewriteResponse;

function run(actions: FlowAction[], from: FlowState = INITIAL_FLOW_STATE): FlowState {
  return actions.reduce(flowReducer, from);
}

const MARKED: FlowAction[] = [
  { type: "goTo", step: "draft" },
  { type: "edit", post: "Thrilled to announce" },
  { type: "roastStarted" },
  { type: "roastSucceeded", roast: ROAST, post: "Thrilled to announce" },
];
const ASKED: FlowAction[] = [
  ...MARKED,
  { type: "questionsStarted" },
  { type: "questionsSucceeded", items: QUESTIONS, fallback: false },
];
const ANSWERED: FlowAction[] = [
  ...ASKED,
  { type: "answer", id: "q1", answer: "9 seconds, now 2" },
  { type: "next" },
  { type: "answer", id: "q2", answer: "3 unused scripts" },
  { type: "next" },
  { type: "answer", id: "q3", answer: "a checkout redesign" },
];
const POSTED: FlowAction[] = [...ANSWERED, { type: "rewriteStarted" }, { type: "rewriteSucceeded", result: RESULT, code: "" }];

test("the flow starts on Home, at the first question", () => {
  assert.equal(INITIAL_FLOW_STATE.step, "home");
  assert.equal(INITIAL_FLOW_STATE.questionIndex, 0);
});

test("the draft path walks home → draft → marked → question 1..3 → post", () => {
  assert.equal(run([{ type: "goTo", step: "draft" }]).step, "draft");
  const waiting = run([...MARKED.slice(0, 3)]);
  assert.equal(waiting.step, "draft", "a roast in flight stays on the draft, the wait is drawn over it");
  assert.equal(run(MARKED).step, "marked");
  const asked = run(ASKED);
  assert.deepEqual([asked.step, asked.questionIndex], ["question", 0]);
  const third = run(ANSWERED);
  assert.deepEqual([third.step, third.questionIndex], ["question", 2]);
  assert.equal(run([{ type: "rewriteStarted" }], third).step, "question", "writing is a wait over the last question");
  assert.equal(run(POSTED).step, "post");
});

test("Next stops at the last question; the last button writes the post instead", () => {
  const state = run([...ANSWERED, { type: "next" }, { type: "next" }]);
  assert.equal(state.questionIndex, 2);
});

test("Skip sends that answer empty and moves on, and stays on the last question", () => {
  const typed = run([...ASKED, { type: "answer", id: "q1", answer: "half typed" }, { type: "skip" }]);
  assert.equal(typed.answers.q1, "");
  assert.equal(typed.questionIndex, 1);
  const last = run([{ type: "skip" }, { type: "skip" }, { type: "skip" }], typed);
  assert.equal(last.questionIndex, 2);
  assert.equal(last.step, "question");
});

test("Back from every step keeps the draft and every answer (US1.4)", () => {
  const posted = run(POSTED);
  const steps: FlowAction[] = [
    { type: "goTo", step: "question", questionIndex: 2 },
    { type: "goTo", step: "question", questionIndex: 1 },
    { type: "goTo", step: "question", questionIndex: 0 },
    { type: "goTo", step: "marked" },
    { type: "goTo", step: "draft" },
    { type: "goTo", step: "home" },
  ];
  let state = posted;
  for (const back of steps) {
    state = flowReducer(state, back);
    assert.equal(state.step, back.type === "goTo" ? back.step : "");
    assert.equal(state.post, "Thrilled to announce");
    assert.deepEqual(state.answers, posted.answers);
    assert.equal(state.rewrite, posted.rewrite, "forward again finds the post");
  }
  const forward = run([{ type: "goTo", step: "post" }], state);
  assert.equal(forward.step, "post");
});

test("going to another step closes the Pro panel and the old error", () => {
  const limited = run([...ANSWERED, { type: "rewriteStarted" }, { type: "rewriteFailed", message: "used up", status: 402, code: "", from: "fixes" }]);
  assert.equal(limited.paywall, "fixes");
  const back = run([{ type: "goTo", step: "question", questionIndex: 1 }], limited);
  assert.equal(back.paywall, null);
  assert.equal(back.error, null);
  assert.equal(back.answers.q3, "a checkout redesign", "the answers stay for tomorrow");
});

test("a failed rewrite stays on the question with the error (the failed screen), answers kept", () => {
  const failed = run([...ANSWERED, { type: "rewriteStarted" }, { type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" }]);
  assert.equal(failed.step, "question");
  assert.equal(failed.error, "down");
  assert.equal(failed.paywall, null);
  assert.equal(failed.answers.q2, "3 unused scripts");
});

test("a stale Back entry never opens an empty step", () => {
  assert.equal(run([{ type: "goTo", step: "post" }]).step, "draft");
  assert.equal(run([{ type: "goTo", step: "marked" }]).step, "draft");
  assert.equal(run([...MARKED, { type: "goTo", step: "post" }]).step, "marked");
  const pastLast = run([...ASKED, { type: "goTo", step: "question", questionIndex: 7 }]);
  assert.deepEqual([pastLast.step, pastLast.questionIndex], ["question", 2]);
  const negative = run([...ASKED, { type: "goTo", step: "question", questionIndex: -1 }]);
  assert.equal(negative.questionIndex, 0);
  const afterReset = run([...POSTED, { type: "reset" }, { type: "goTo", step: "post" }]);
  assert.equal(afterReset.step, "draft");
});

test("reachableStep keeps a step whose data is there", () => {
  const asked = run(ASKED);
  assert.deepEqual(reachableStep(asked, "question", 1), { step: "question", questionIndex: 1 });
  assert.deepEqual(reachableStep(asked, "home", 1), { step: "home", questionIndex: 0 });
  assert.deepEqual(reachableStep(run(POSTED), "post", 0), { step: "post", questionIndex: 2 });
});

test("a new roast after going back clears the fix and lands on the new marked draft", () => {
  const again = run([
    ...POSTED,
    { type: "goTo", step: "draft" },
    { type: "edit", post: "Second draft" },
    { type: "roastStarted" },
    { type: "roastSucceeded", roast: ROAST, post: "Second draft" },
  ]);
  assert.equal(again.step, "marked");
  assert.equal(again.questions, null);
  assert.deepEqual(again.answers, {});
  assert.equal(again.questionIndex, 0);
});

test("a refused paste stays on the draft", () => {
  const refused = run([{ type: "goTo", step: "draft" }, { type: "roastStarted" }, { type: "roastRefused", message: "junk" }]);
  assert.equal(refused.step, "draft");
});

test("reset goes back to Home at the first question and keeps the code", () => {
  const state = run([...POSTED, { type: "codeLoaded", code: "PRO" }, { type: "reset" }]);
  assert.deepEqual(state, { ...INITIAL_FLOW_STATE, accessCode: "PRO" });
});

test("canWriteNow needs one answer with text (the server's rule, ADR-004)", () => {
  assert.equal(canWriteNow(run(ASKED)), false);
  assert.equal(canWriteNow(run([...ASKED, { type: "answer", id: "q1", answer: "   " }])), false);
  assert.equal(canWriteNow(run([...ASKED, { type: "answer", id: "q2", answer: "3" }])), true);
  assert.equal(canWriteNow(run([...ASKED, { type: "skip" }, { type: "skip" }, { type: "skip" }])), false);
  assert.equal(canWriteNow(INITIAL_FLOW_STATE), false);
});
