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
    { type: "rewriteFailed", message: "bad code", status: 400, code: "TYPO", from: "fixes" },
  ]);
  assert.equal(messy.paywall, "fixes");
  const state = run([{ type: "roastStarted" }, { type: "roastSucceeded", roast: ROAST, post: "other" }], messy);
  assert.equal(state.roastedPost, "other");
  assert.equal(state.questions, null);
  assert.deepEqual(state.answers, {});
  assert.equal(state.rewrite, null);
  assert.equal(state.paywall, null);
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
    { type: "rewriteFailed", message: "isn't valid", status: 400, code: "TYPO", from: "fixes" },
  ]);
  assert.equal(state.paywall, "fixes");
  assert.equal(state.rejectedCode, "TYPO");
  assert.equal(state.accessCode, "GOOD");
  assert.equal(state.error, "isn't valid");
  assert.equal(phaseOf(state), "questions_ready", "the paywall sits on top of the phase");
});

test("402 opens the paywall without a rejected code; other failures only set the error", () => {
  const quota = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "quota", status: 402, code: "", from: "fixes" },
  ]);
  assert.equal(quota.paywall, "fixes");
  assert.equal(quota.rejectedCode, "");
  assert.equal(quota.error, null, "running out of free posts is not an error: the paywall says it (035 S2)");
  const usedUpCode = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "code used up", status: 402, code: "GOOD", from: "fixes" },
  ]);
  assert.equal(usedUpCode.error, "code used up", "a code that stopped working is still said");
  const outage = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" },
  ]);
  assert.equal(outage.paywall, null);
  assert.equal(outage.error, "down");
});

test("401 asks for sign-in without the paywall, and the next try, a new roast or Back clears it", () => {
  const refused = run([
    ...ASKED,
    { type: "answer", id: "q1", answer: "40 teams" },
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "Sign in with Google to get 3 free rewrites.", status: 401, code: "", from: "fixes" },
  ]);
  assert.equal(refused.signIn, true);
  assert.equal(refused.paywall, null);
  assert.equal(refused.error, "Sign in with Google to get 3 free rewrites.");
  assert.equal(refused.answers.q1, "40 teams", "the answers stay for after sign-in");
  assert.equal(run([{ type: "rewriteStarted" }], refused).signIn, false);
  assert.equal(run([{ type: "goTo", step: "question", questionIndex: 0 }], refused).signIn, false);
  assert.equal(run([{ type: "roastStarted" }], refused).signIn, false);
  assert.equal(run([{ type: "reset" }], refused).signIn, false);
  const outage = run([{ type: "rewriteStarted" }, { type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" }], refused);
  assert.equal(outage.signIn, false, "a later outage is not a sign-in problem");
});

test("an accepted code becomes active, marks the rewrite paid and closes the paywall", () => {
  const state = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "quota", status: 402, code: "", from: "fixes" },
    { type: "rewriteStarted" },
    { type: "rewriteSucceeded", result: RESULT, code: "PRO" },
  ]);
  assert.equal(state.accessCode, "PRO");
  assert.equal(state.rewrite?.paid, true);
  assert.equal(state.paywall, null);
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

// Paywall (spec 005 US2, FR-003): it opens on a tap the visitor can't finish without Pro, never by itself.

const FREE_RESULT = { ...RESULT, locked: ["x", "threads"] } as FixRewriteResponse;
const PRO_RESULT = { ...RESULT, locked: [] as string[] } as FixRewriteResponse;
const FREE_DONE: FlowAction[] = [...ASKED, { type: "rewriteStarted" }, { type: "rewriteSucceeded", result: FREE_RESULT, code: "" }];

test("arriving, with or without a saved code, opens no paywall", () => {
  assert.equal(INITIAL_FLOW_STATE.paywall, null);
  assert.equal(run([{ type: "codeLoaded", code: "" }]).paywall, null);
  assert.equal(run([{ type: "codeLoaded", code: "EXPIRED" }]).paywall, null);
});

test("no step of a free fix opens the paywall, the result with locked channels included", () => {
  let state = INITIAL_FLOW_STATE;
  for (const action of [...FREE_DONE, { type: "editRewrite", text: "mine" }, { type: "edit", post: "next" }] as FlowAction[]) {
    state = flowReducer(state, action);
    assert.equal(state.paywall, null, action.type);
  }
});

test("tapping a locked channel opens the paywall there and clears an old error", () => {
  const state = run([
    ...FREE_DONE,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" },
    { type: "lockedTapped" },
  ]);
  assert.equal(state.paywall, "channels");
  assert.equal(state.error, null);
  assert.equal(state.rewrite?.result, FREE_RESULT);
});

test("lockedTapped does nothing when no channel is locked", () => {
  assert.equal(run([{ type: "lockedTapped" }]).paywall, null);
  assert.equal(run([...ASKED, { type: "rewriteStarted" }, { type: "rewriteSucceeded", result: PRO_RESULT, code: "PRO" }, { type: "lockedTapped" }]).paywall, null);
});

test("a code typed under the channels fails there, and an accepted one closes the paywall", () => {
  const rejected = run([
    ...FREE_DONE,
    { type: "lockedTapped" },
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "isn't valid", status: 400, code: "TYPO", from: "channels" },
  ]);
  assert.equal(rejected.paywall, "channels");
  assert.equal(rejected.rejectedCode, "TYPO");
  const outage = run([{ type: "rewriteStarted" }, { type: "rewriteFailed", message: "down", status: 503, code: "PRO", from: "channels" }], rejected);
  assert.equal(outage.paywall, "channels", "an outage keeps the code field open to try again");
  const accepted = run([{ type: "rewriteStarted" }, { type: "rewriteSucceeded", result: PRO_RESULT, code: "PRO" }], outage);
  assert.equal(accepted.paywall, null);
});

test("running out from the Rewrite button moves the paywall up to the questions: never two", () => {
  const channels = run([...FREE_DONE, { type: "lockedTapped" }, { type: "rewriteStarted" }]);
  assert.equal(run([{ type: "rewriteFailed", message: "quota", status: 402, code: "", from: "fixes" }], channels).paywall, "fixes");
  // An outage there closes it, so the error shows next to the button that was pressed.
  assert.equal(run([{ type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" }], channels).paywall, null);
});

test("starting another roast closes the paywall, so a failed roast shows its own error", () => {
  const state = run([...FREE_DONE, { type: "lockedTapped" }, { type: "roastStarted" }, { type: "roastFailed", message: "down" }]);
  assert.equal(state.paywall, null);
  assert.equal(state.error, "down");
});

// A saved code that has ended (spec 03 F5b): back on Free, and told so.

test("a dropped saved code stops counting as Pro, and the notice stays with the free result", () => {
  const state = run([
    ...ASKED,
    { type: "codeLoaded", code: "OLD" },
    { type: "rewriteStarted" },
    { type: "savedCodeDropped", notice: "ended" },
    { type: "rewriteSucceeded", result: FREE_RESULT, code: "" },
  ]);
  assert.equal(state.accessCode, "");
  assert.equal(state.codeNotice, "ended");
  assert.equal(state.rewrite?.paid, false);
  assert.equal(state.paywall, null);
});

test("the notice also shows when the free fixes are used up, and goes with the next request or a reset", () => {
  const state = run([
    ...ASKED,
    { type: "codeLoaded", code: "OLD" },
    { type: "rewriteStarted" },
    { type: "savedCodeDropped", notice: "ended" },
    { type: "rewriteFailed", message: "quota", status: 402, code: "", from: "fixes" },
  ]);
  assert.equal(state.paywall, "fixes");
  assert.equal(state.codeNotice, "ended");
  for (const next of [{ type: "rewriteStarted" }, { type: "roastStarted" }, { type: "reset" }] as FlowAction[]) {
    assert.equal(flowReducer(state, next).codeNotice, null, next.type);
  }
});

test("a used-up code gives a free result but stays active: the Pro period hasn't ended (spec 03 F5c)", () => {
  const state = run([
    ...ASKED,
    { type: "codeLoaded", code: "PRO" },
    { type: "rewriteStarted" },
    { type: "savedCodeUsedUp", notice: "used up" },
    { type: "rewriteSucceeded", result: FREE_RESULT, code: "" },
  ]);
  assert.equal(state.accessCode, "PRO");
  assert.equal(state.codeNotice, "used up");
  assert.equal(state.rewrite?.paid, false);
});

test("going back one question keeps every answer and the position moves to the earlier question", () => {
  const second = run([...ASKED, { type: "answer", id: "q1", answer: "40 teams" }, { type: "next" }]);
  assert.equal(second.questionIndex, 1);
  const back = run([{ type: "goTo", step: "question", questionIndex: second.questionIndex - 1 }], second);
  assert.equal(back.step, "question");
  assert.equal(back.questionIndex, 0);
  assert.equal(back.answers.q1, "40 teams");
});

test("a failed marking is told apart from a refused paste, and ends with the next move", () => {
  const failed = run([{ type: "edit", post: "Thrilled" }, { type: "roastStarted" }, { type: "roastFailed", message: "down" }]);
  assert.equal(failed.markFailed, true);
  assert.equal(failed.post, "Thrilled");
  assert.equal(run([{ type: "roastStarted" }], failed).markFailed, false);
  assert.equal(run([{ type: "goTo", step: "draft" }], failed).markFailed, false);
  assert.equal(run([{ type: "reset" }], failed).markFailed, false);
  const refused = run([{ type: "roastStarted" }, { type: "roastRefused", message: "junk" }]);
  assert.equal(refused.markFailed, false);
  assert.equal(refused.error, "junk");
});
