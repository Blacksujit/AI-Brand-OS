// Run: node --test lib/flow/reducer.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import { flowReducer, INITIAL_FLOW_STATE, opensPaywall, phaseOf } from "./reducer.ts";
import type { FlowAction, FlowState } from "./types.ts";

const ROAST = { score: 64 } as unknown as RoastResponse;
const QUESTIONS: FixQuestion[] = [
  { id: "q1", quote: "game-changer", ask: "What changed, exactly?" },
  { id: "q2", quote: "excited", ask: "Why now?" },
];
const RESULT = { post: "Shipped v2 to 40 teams." } as unknown as FixRewriteResponse;

function run(actions: FlowAction[], from: FlowState = INITIAL_FLOW_STATE): FlowState {
  return actions.reduce(flowReducer, from);
}

const ROASTED: FlowAction[] = [
  { type: "edit", post: "cursed" },
  { type: "roastStarted" },
  { type: "roastSucceeded", roast: ROAST, post: "cursed" },
];
const ASKED: FlowAction[] = [
  ...ROASTED,
  { type: "questionsStarted" },
  { type: "questionsSucceeded", items: QUESTIONS, fallback: false },
];

test("the happy path walks idle → marked → questions_ready → answering → rewriting → done", () => {
  assert.equal(phaseOf(INITIAL_FLOW_STATE), "idle");
  assert.equal(phaseOf(run(ROASTED)), "marked");
  assert.equal(phaseOf(run(ASKED)), "questions_ready");
  const answered = run([...ASKED, { type: "answer", id: "q1", answer: "40 teams" }]);
  assert.equal(phaseOf(answered), "answering");
  const rewriting = run([{ type: "rewriteStarted" }], answered);
  assert.equal(phaseOf(rewriting), "rewriting");
  assert.equal(rewriting.busy, "rewrite");
  const done = run([{ type: "rewriteSucceeded", result: RESULT, code: "" }], rewriting);
  assert.equal(phaseOf(done), "done");
  assert.deepEqual(done.rewrite, { result: RESULT, text: RESULT.post, paid: false });
  assert.equal(done.busy, null);
});

test("a whitespace-only answer does not count as answering", () => {
  assert.equal(phaseOf(run([...ASKED, { type: "answer", id: "q1", answer: "   " }])), "questions_ready");
});

test("roastStarted with a post replaces the textarea (example chips) and clears the old error", () => {
  const failed = run([{ type: "roastStarted" }, { type: "roastFailed", message: "down" }]);
  assert.equal(failed.error, "down");
  const next = run([{ type: "roastStarted", post: "example" }], failed);
  assert.equal(next.post, "example");
  assert.equal(next.error, null);
  assert.equal(next.busy, "roast");
});

test("a failed roast keeps the previous result on screen", () => {
  const state = run([...ASKED, { type: "roastStarted" }, { type: "roastFailed", message: "down" }]);
  assert.equal(state.roast, ROAST);
  assert.equal(state.questions?.items, QUESTIONS);
  assert.equal(state.error, "down");
  assert.equal(state.busy, null);
});

test("a refused roast (junk) clears the previous result so only the message shows (spec 002 US1 #7)", () => {
  const state = run([...ASKED, { type: "edit", post: "asdkj qwe" }, { type: "roastStarted" }, { type: "roastRefused", message: "junk" }]);
  assert.equal(state.roast, null);
  assert.equal(state.roastedPost, "");
  assert.equal(state.questions, null);
  assert.equal(state.post, "asdkj qwe");
  assert.equal(state.error, "junk");
  assert.equal(state.busy, null);
  assert.equal(phaseOf(state), "idle");
});

test("a new roast clears the whole fix (questions, answers, rewrite, paywall, rejected code)", () => {
  const messy = run([
    ...ASKED,
    { type: "answer", id: "q1", answer: "x" },
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "bad code", status: 400, code: "TYPO" },
  ]);
  assert.equal(messy.paywall, true);
  const state = run([{ type: "roastStarted" }, { type: "roastSucceeded", roast: ROAST, post: "other" }], messy);
  assert.equal(state.roastedPost, "other");
  assert.equal(state.questions, null);
  assert.deepEqual(state.answers, {});
  assert.equal(state.rewrite, null);
  assert.equal(state.paywall, false);
  assert.equal(state.rejectedCode, "");
});

test("fresh questions reset earlier answers", () => {
  const state = run([
    ...ASKED,
    { type: "answer", id: "q1", answer: "x" },
    { type: "questionsStarted" },
    { type: "questionsSucceeded", items: QUESTIONS, fallback: true },
  ]);
  assert.deepEqual(state.answers, {});
  assert.equal(state.questions?.fallback, true);
});

test("opensPaywall: 402 always, 400 only when a code was sent", () => {
  assert.equal(opensPaywall(402, ""), true);
  assert.equal(opensPaywall(400, "TYPO"), true);
  assert.equal(opensPaywall(400, ""), false);
  assert.equal(opensPaywall(503, "CODE"), false);
});

test("a rejected code opens the paywall and never becomes the active code", () => {
  const state = run([
    ...ASKED,
    { type: "codeLoaded", code: "GOOD" },
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "isn't valid", status: 400, code: "TYPO" },
  ]);
  assert.equal(state.paywall, true);
  assert.equal(state.rejectedCode, "TYPO");
  assert.equal(state.accessCode, "GOOD");
  assert.equal(state.error, "isn't valid");
  assert.equal(phaseOf(state), "questions_ready", "the paywall sits on top of the phase");
});

test("402 opens the paywall without a rejected code; other failures only set the error", () => {
  const quota = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "quota", status: 402, code: "" },
  ]);
  assert.equal(quota.paywall, true);
  assert.equal(quota.rejectedCode, "");
  const outage = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "down", status: 503, code: "" },
  ]);
  assert.equal(outage.paywall, false);
  assert.equal(outage.error, "down");
});

test("an accepted code becomes active, marks the rewrite paid and closes the paywall", () => {
  const state = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "quota", status: 402, code: "" },
    { type: "rewriteStarted" },
    { type: "rewriteSucceeded", result: RESULT, code: "PRO" },
  ]);
  assert.equal(state.accessCode, "PRO");
  assert.equal(state.rewrite?.paid, true);
  assert.equal(state.paywall, false);
  assert.equal(state.rejectedCode, "");
});

test("a free rewrite keeps the stored code untouched", () => {
  const state = run([
    ...ASKED,
    { type: "codeLoaded", code: "OLD" },
    { type: "rewriteStarted" },
    { type: "rewriteSucceeded", result: RESULT, code: "" },
  ]);
  assert.equal(state.accessCode, "OLD");
});

test("editing the rewrite changes only its text; with no rewrite it is a no-op", () => {
  const done = run([...ASKED, { type: "rewriteStarted" }, { type: "rewriteSucceeded", result: RESULT, code: "" }]);
  const edited = run([{ type: "editRewrite", text: "mine" }], done);
  assert.equal(edited.rewrite?.text, "mine");
  assert.equal(edited.rewrite?.result, RESULT);
  assert.equal(run([{ type: "editRewrite", text: "x" }]), INITIAL_FLOW_STATE);
});

test("reset returns to idle but keeps the access code", () => {
  const state = run([...ASKED, { type: "codeLoaded", code: "PRO" }, { type: "reset" }]);
  assert.deepEqual(state, { ...INITIAL_FLOW_STATE, accessCode: "PRO" });
  assert.equal(phaseOf(state), "idle");
});

test("an unscored roast (not English) still opens the marked phase, so questions are offered (spec 002 US4)", () => {
  const unscored: RoastResponse = { scored: false, reason: "not-english", message: "English only" };
  const marked = run([{ type: "edit", post: "हिंदी" }, { type: "roastStarted" }, { type: "roastSucceeded", roast: unscored, post: "हिंदी" }]);
  assert.equal(phaseOf(marked), "marked");
  assert.deepEqual(marked.roast, unscored);

  const rescored = run([{ type: "roastStarted" }, { type: "roastSucceeded", roast: ROAST, post: "cursed" }], marked);
  assert.equal(rescored.roast, ROAST);
  assert.equal(run([{ type: "reset" }], marked).roast, null);
});
