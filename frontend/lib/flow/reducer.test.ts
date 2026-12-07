// Run: node --test lib/flow/reducer.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import { flowReducer, hasLongAnswer, INITIAL_FLOW_STATE, isSpokenPost, opensPaywall, phaseOf, postToRewrite } from "./reducer.ts";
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
  const outage = run([
    ...ASKED,
    { type: "rewriteStarted" },
    { type: "rewriteFailed", message: "down", status: 503, code: "", from: "fixes" },
  ]);
  assert.equal(outage.paywall, null);
  assert.equal(outage.error, "down");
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

// Spoken posts (spec 006 ADR-003, ADR-009)

const SAID = "We moved 40 clinics to the new system in June.";
const CORRECTED = "We moved 14 clinics to the new system in June.";
const HEARD: FlowAction[] = [{ type: "transcribed", text: SAID }];
const GOT_QUESTIONS: FlowAction = { type: "spokenQuestionsSucceeded", about: SAID, items: QUESTIONS, fallback: false };
const HEARD_AND_ASKED: FlowAction[] = [...HEARD, GOT_QUESTIONS];
const WRITTEN: FlowAction[] = [{ type: "rewriteStarted" }, { type: "rewriteSucceeded", result: RESULT, code: "" }];

test("a transcript fills the box, asks for questions at once and clears the old result, but keeps the access code", () => {
  const state = run([
    { type: "codeLoaded", code: "GOOD" },
    ...ASKED,
    { type: "answer", id: "q1", answer: "x" },
    { type: "rewriteStarted" },
    { type: "savedCodeUsedUp", notice: "used up" },
    { type: "rewriteSucceeded", result: RESULT, code: "" },
    ...HEARD,
  ]);
  assert.deepEqual(state, { ...INITIAL_FLOW_STATE, accessCode: "GOOD", post: SAID, roastedPost: SAID, spoken: true, askingAbout: SAID });
  assert.equal(phaseOf(state), "idle", "nothing is written until the visitor asks for it");
  assert.equal(state.busy, null, "the post can be written without waiting for the questions");
});

test("a transcript clears the error of an earlier try", () => {
  assert.equal(run([{ type: "roastStarted" }, { type: "roastFailed", message: "down" }, ...HEARD]).error, null);
});

test("questions arrive next to the transcript, without a roast, and leave corrections alone", () => {
  const state = run([...HEARD, { type: "edit", post: CORRECTED }, GOT_QUESTIONS]);
  assert.equal(state.post, CORRECTED);
  assert.equal(state.roast, null);
  assert.equal(state.askingAbout, null);
  assert.equal(phaseOf(state), "questions_ready");
  assert.equal(isSpokenPost(state), true);
});

test("the text in the box is what gets written, also when it was corrected after the questions came", () => {
  const corrected = run([...HEARD_AND_ASKED, { type: "answer", id: "q1", answer: "x" }, { type: "edit", post: CORRECTED }]);
  assert.equal(postToRewrite(corrected), CORRECTED);
  assert.deepEqual(corrected.answers, { q1: "x" }, "correcting keeps the answers");

  const done = run(WRITTEN, corrected);
  assert.equal(done.roastedPost, CORRECTED, "the result belongs to the text that was sent");
  assert.equal(postToRewrite(run([{ type: "edit", post: "We moved 15 clinics." }], done)), "We moved 15 clinics.");
});

test("a typed post is rewritten as it was roasted, whatever is in the box by now", () => {
  assert.equal(postToRewrite(run([...ASKED, { type: "edit", post: "something else" }])), "cursed");
  assert.equal(run([...ASKED, { type: "edit", post: "something else" }, { type: "rewriteStarted" }]).roastedPost, "cursed");
});

test("late questions are ignored: after another recording, a rewrite, an example or a reset", () => {
  const late: FlowAction[] = [GOT_QUESTIONS, { type: "spokenQuestionsFailed", about: SAID, message: "down" }];
  const left: FlowAction[][] = [
    [{ type: "transcribed", text: "Another story about 3 clinics." }],
    [{ type: "rewriteStarted" }],
    WRITTEN,
    [{ type: "roastStarted", post: "example" }],
    [{ type: "edit", post: "" }],
    [{ type: "reset" }],
  ];
  for (const actions of left) {
    const before = run([...HEARD, ...actions]);
    for (const reply of late) assert.deepEqual(run([reply], before), before);
  }
});

test("without questions the post can still be written", () => {
  const failed = run([...HEARD, { type: "spokenQuestionsFailed", about: SAID, message: null }]);
  assert.deepEqual([failed.questions, failed.askingAbout, failed.error], [null, null, null]);
  assert.equal(isSpokenPost(failed), true);
  const done = run(WRITTEN, failed);
  assert.equal(phaseOf(done), "done");
  assert.equal(isSpokenPost(done), true);
});

test("a transcript refused when asking for questions shows why and stays to correct", () => {
  const state = run([...HEARD, { type: "spokenQuestionsFailed", about: SAID, message: "too short" }]);
  assert.deepEqual([state.post, state.spoken, state.error], [SAID, true, "too short"]);
});

test("correcting the transcript stays in spoken mode; emptying the box leaves it, questions included", () => {
  const corrected = run([...HEARD_AND_ASKED, { type: "edit", post: CORRECTED }]);
  assert.equal(corrected.spoken, true);
  const emptied = run([{ type: "edit", post: " \n" }], corrected);
  // Otherwise the uncorrected transcript could still be written.
  assert.deepEqual([emptied.spoken, emptied.questions, emptied.roastedPost], [false, null, ""]);
  assert.equal(isSpokenPost(emptied), false);
  assert.equal(run([{ type: "edit", post: "My own post" }], emptied).spoken, false);
});

test("emptying the box after a post was written keeps that post, as a spoken one", () => {
  const state = run([...HEARD_AND_ASKED, { type: "edit", post: CORRECTED }, ...WRITTEN, { type: "edit", post: "" }]);
  assert.equal(state.spoken, false);
  assert.equal(phaseOf(state), "done");
  assert.equal(isSpokenPost(state), true);
  assert.equal(postToRewrite(state), CORRECTED);
});

test("an example chip or a reset leaves spoken mode", () => {
  const example = run([...HEARD_AND_ASKED, { type: "roastStarted", post: "example" }]);
  assert.deepEqual([example.spoken, example.questions], [false, null]);
  assert.equal(isSpokenPost(run([{ type: "roastSucceeded", roast: ROAST, post: "example" }], example)), false);
  const reset = run([...HEARD_AND_ASKED, { type: "reset" }]);
  assert.equal(reset.spoken, false);
  assert.equal(isSpokenPost(reset), false);
});

test("a typed rewrite that lands after a reset is not shown as a spoken one", () => {
  assert.equal(isSpokenPost(run([...ASKED, { type: "rewriteStarted" }, { type: "reset" }, { type: "rewriteSucceeded", result: RESULT, code: "" }])), false);
});

test("a typed post is never a spoken one", () => {
  assert.equal(isSpokenPost(INITIAL_FLOW_STATE), false);
  assert.equal(isSpokenPost(run(ROASTED)), false);
  assert.equal(isSpokenPost(run(ASKED)), false);
});

test("a spoken answer fills an empty field and is added after what is already typed", () => {
  const empty = run([...ASKED, { type: "answerSpoken", id: "q1", text: " About 400\nrecords. " }]);
  assert.equal(empty.answers.q1, "About 400 records.");

  const typed = run([{ type: "answerSpoken", id: "q1", text: "About 400." }], { ...empty, answers: { q1: "In March. ", q2: "Meera" } });
  assert.deepEqual(typed.answers, { q1: "In March. About 400.", q2: "Meera" });
});

test("a spoken answer over the limit is kept whole for the visitor to shorten", () => {
  const long = "word ".repeat(120).trim();
  const state = run([...ASKED, { type: "answerSpoken", id: "q1", text: long }]);
  assert.equal(state.answers.q1, long);
  assert.equal(hasLongAnswer(state.answers), true);
});

test("the answer limit counts what is sent: 400 characters fit, spaces around them don't count", () => {
  assert.equal(hasLongAnswer({ q1: ` ${"a".repeat(400)} ` }), false);
  assert.equal(hasLongAnswer({ q1: "short", q2: "a".repeat(401) }), true);
  assert.equal(hasLongAnswer({}), false);
});
