// Run: node --import ./test/alias.mjs --test lib/flow/persist.test.ts
// The tab keeps the work (spec 007 FR-005, plan ADR-003).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import { flowReducer, INITIAL_FLOW_STATE } from "./reducer.ts";
import { FLOW_STORAGE_KEY, FLOW_STORAGE_MAX_CHARS, restoreFlow, saveFlow, type KeyValueStore } from "./persist.ts";
import type { FlowAction, FlowState } from "./types.ts";

class MemoryStore implements KeyValueStore {
  values = new Map<string, string>();
  failWrites = false;
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("QuotaExceededError");
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    this.values.delete(key);
  }
}

const ROAST = { scored: true, score: 71, share: { token: "t" } } as unknown as RoastResponse;
const QUESTIONS: FixQuestion[] = [
  { id: "q1", quote: "seamless", ask: "What was slow?" },
  { id: "q2", quote: "insights", ask: "What did you find?" },
];
const RESULT = {
  post: "A furniture store hired me.",
  unsupported: [],
  sentences: [],
  names: [],
  versions: [],
  locked: [],
} as unknown as FixRewriteResponse;

function run(actions: FlowAction[], from: FlowState = INITIAL_FLOW_STATE): FlowState {
  return actions.reduce(flowReducer, from);
}

const ON_Q2 = run([
  { type: "goTo", step: "draft" },
  { type: "edit", post: "Thrilled" },
  { type: "roastStarted" },
  { type: "roastSucceeded", roast: ROAST, post: "Thrilled" },
  { type: "questionsStarted" },
  { type: "questionsSucceeded", items: QUESTIONS, fallback: true },
  { type: "answer", id: "q1", answer: "9 s, now 2" },
  { type: "next" },
  { type: "answer", id: "q2", answer: "half typ" },
  { type: "codeLoaded", code: "SECRET-PRO" },
]);

function reload(store: KeyValueStore): FlowState {
  const saved = restoreFlow(store);
  return saved ? flowReducer(INITIAL_FLOW_STATE, { type: "restored", saved }) : INITIAL_FLOW_STATE;
}

test("a reload on question 2 comes back to question 2 with every answer", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  const back = reload(store);
  assert.equal(back.step, "question");
  assert.equal(back.questionIndex, 1);
  assert.deepEqual(back.answers, ON_Q2.answers);
  assert.equal(back.post, "Thrilled");
  assert.equal(back.roastedPost, "Thrilled");
  assert.deepEqual(back.roast, ROAST);
  assert.deepEqual(back.questions, ON_Q2.questions);
});

test("the trip to Google keeps the mark that a sign-in was asked for (spec 038)", () => {
  const store = new MemoryStore();
  saveFlow(store, run([{ type: "rewriteStarted" }, { type: "rewriteFailed", message: "Sign in", status: 401, code: "", from: "fixes" }], ON_Q2));
  const back = reload(store);
  assert.equal(back.signIn, true);
  assert.equal(back.error, null);
  assert.equal(back.step, "question");
  assert.deepEqual(back.answers, ON_Q2.answers);
});

test("work saved before the mark existed still loads, and an odd mark counts as none", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  const saved = JSON.parse(store.getItem(FLOW_STORAGE_KEY) ?? "{}") as Record<string, unknown>;
  for (const signIn of [undefined, "yes", null]) {
    store.setItem(FLOW_STORAGE_KEY, JSON.stringify({ ...saved, signIn }));
    const back = reload(store);
    assert.equal(back.signIn, false);
    assert.deepEqual(back.answers, ON_Q2.answers);
  }
});

test("a reload on the post keeps the post and its edits", () => {
  const store = new MemoryStore();
  const posted = run([
    { type: "rewriteStarted" },
    { type: "rewriteSucceeded", result: RESULT, code: "" },
    { type: "editRewrite", text: "edited" },
  ], ON_Q2);
  saveFlow(store, posted);
  const back = reload(store);
  assert.equal(back.step, "post");
  assert.equal(back.rewrite?.text, "edited");
});

test("the Pro code, the busy state, the error and the Pro panel are never saved", () => {
  const store = new MemoryStore();
  saveFlow(store, { ...ON_Q2, busy: "rewrite", error: "boom", paywall: "fixes", rejectedCode: "TYPO", codeNotice: "n" });
  const raw = store.getItem(FLOW_STORAGE_KEY) ?? "";
  assert.doesNotMatch(raw, /SECRET-PRO|TYPO|boom|"busy"|"paywall"|"codeNotice"/);
  const back = reload(store);
  assert.equal(back.busy, null);
  assert.equal(back.error, null);
  assert.equal(back.paywall, null);
  assert.equal(back.accessCode, "");
});

test("restoring keeps the code loaded from localStorage", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  const saved = restoreFlow(store);
  assert.ok(saved);
  const withCode = run([{ type: "codeLoaded", code: "PRO" }, { type: "restored", saved }]);
  assert.equal(withCode.accessCode, "PRO");
});

test("bad JSON, another version, a wrong shape or nothing saved all start at Home", () => {
  const cases = [
    "{not json",
    JSON.stringify({ version: 999, step: "question" }),
    JSON.stringify({ version: 1, step: "nowhere" }),
    JSON.stringify({ version: 1, step: "question", answers: "not an object" }),
    JSON.stringify({ version: 1, step: "question", post: 5 }),
    JSON.stringify({ version: 1, step: "question", answers: { q1: 5 } }),
    JSON.stringify(null),
    JSON.stringify([1, 2]),
  ];
  for (const raw of cases) {
    const store = new MemoryStore();
    store.setItem(FLOW_STORAGE_KEY, raw);
    assert.equal(restoreFlow(store), null, raw);
  }
  assert.equal(restoreFlow(new MemoryStore()), null);
});

test("saved data whose step lost its data is clamped to a step that has it", () => {
  const store = new MemoryStore();
  store.setItem(
    FLOW_STORAGE_KEY,
    JSON.stringify({ version: 1, step: "post", questionIndex: 0, post: "x", roastedPost: "", roast: null, questions: null, answers: {}, rewrite: null }),
  );
  assert.equal(reload(store).step, "draft");
});

test("over the size cap nothing is saved and the old copy goes, so a reload never brings back stale work", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  saveFlow(store, { ...ON_Q2, post: "x".repeat(FLOW_STORAGE_MAX_CHARS) });
  assert.equal(store.getItem(FLOW_STORAGE_KEY), null);
  store.setItem(FLOW_STORAGE_KEY, JSON.stringify({ version: 1, step: "home", post: "y".repeat(FLOW_STORAGE_MAX_CHARS) }));
  assert.equal(restoreFlow(store), null);
});

test("Home with nothing typed clears the saved copy", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  saveFlow(store, { ...INITIAL_FLOW_STATE, accessCode: "PRO" });
  assert.equal(store.getItem(FLOW_STORAGE_KEY), null);
});

test("storage that refuses writes or reads (private mode, full) never throws", () => {
  const store = new MemoryStore();
  store.failWrites = true;
  assert.doesNotThrow(() => saveFlow(store, ON_Q2));
  const broken: KeyValueStore = {
    getItem: () => {
      throw new Error("SecurityError");
    },
    setItem: () => {
      throw new Error("SecurityError");
    },
    removeItem: () => {
      throw new Error("SecurityError");
    },
  };
  assert.equal(restoreFlow(broken), null);
  assert.doesNotThrow(() => saveFlow(broken, INITIAL_FLOW_STATE));
});

test("each person's flow has its own key: saving one never touches another (spec 033)", () => {
  const store = new MemoryStore();
  const author = run([{ type: "edit", post: "My own draft" }]);
  const client = run([{ type: "edit", post: "Client draft" }]);
  saveFlow(store, author);
  saveFlow(store, client, `${FLOW_STORAGE_KEY}:p-1`);
  assert.equal(restoreFlow(store)?.post, "My own draft");
  assert.equal(restoreFlow(store, `${FLOW_STORAGE_KEY}:p-1`)?.post, "Client draft");
  saveFlow(store, INITIAL_FLOW_STATE, `${FLOW_STORAGE_KEY}:p-1`);
  assert.equal(restoreFlow(store, `${FLOW_STORAGE_KEY}:p-1`), null);
  assert.equal(restoreFlow(store)?.post, "My own draft");
});

test("a draft handed over from /home is marked once, not again after a reload", () => {
  const store = new MemoryStore();
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "draft", post: "Thrilled", markOnLoad: true });
  const arrived = reload(store);
  assert.equal(arrived.markOnLoad, true);
  saveFlow(store, flowReducer(arrived, { type: "roastStarted" }));
  const again = reload(store);
  assert.equal(again.markOnLoad, false);
  assert.equal(again.post, "Thrilled");
});

test("work saved before the hand-off mark existed still loads and marks nothing", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_Q2);
  const raw = JSON.parse(store.values.get(FLOW_STORAGE_KEY) ?? "{}") as Record<string, unknown>;
  delete raw.markOnLoad;
  store.values.set(FLOW_STORAGE_KEY, JSON.stringify(raw));
  const state = reload(store);
  assert.equal(state.step, "question");
  assert.equal(state.markOnLoad, false);
});

const GIVEN = {
  answers: [{ ...QUESTIONS[0], answer: "9 s, now 2" }],
  facts: [{ id: "f1", text: "First hire in Pune.", question: "Where?", givenAt: "2026-12-01T00:00:00.000Z" }],
};
const ON_POST = run([{ type: "rewriteStarted" }, { type: "rewriteSucceeded", result: RESULT, code: "", given: GIVEN }], ON_Q2);

test("a reload on the finished post keeps the words its lines came from (spec 038)", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_POST);
  const back = reload(store);
  assert.equal(back.step, "post");
  assert.deepEqual(back.rewrite, { result: RESULT, text: RESULT.post, paid: false, given: GIVEN });
});

test("a post saved without those words, or with damaged ones, still comes back", () => {
  const store = new MemoryStore();
  saveFlow(store, ON_POST);
  const saved = JSON.parse(store.getItem(FLOW_STORAGE_KEY) ?? "{}") as { rewrite: Record<string, unknown> };
  for (const given of [undefined, null, "x", {}, { answers: [{ ask: 1 }], facts: [] }, { answers: [], facts: [null] }]) {
    store.setItem(FLOW_STORAGE_KEY, JSON.stringify({ ...saved, rewrite: { ...saved.rewrite, given } }));
    const back = reload(store);
    assert.equal(back.step, "post");
    assert.deepEqual(back.rewrite, { result: RESULT, text: RESULT.post, paid: false });
  }
});
