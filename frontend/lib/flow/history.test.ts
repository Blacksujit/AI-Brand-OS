// Run: node --import ./test/alias.mjs --test lib/flow/history.test.ts
// Back goes one step back and loses nothing (spec 007, plan ADR-002).
import { test } from "node:test";
import assert from "node:assert/strict";
import { historyWrite, readHistoryEntry } from "./history.ts";

const HOME = { step: "home", q: 0 } as const;
const DRAFT = { step: "draft", q: 0 } as const;
const Q0 = { step: "question", q: 0 } as const;
const Q1 = { step: "question", q: 1 } as const;

test("a new step, and a new question, each get their own entry", () => {
  assert.equal(historyWrite({ current: HOME, wanted: DRAFT, first: false, fromPop: false }), "push");
  assert.equal(historyWrite({ current: Q0, wanted: Q1, first: false, fromPop: false }), "push");
});

test("the first write replaces the entry the visitor is on, so Back leaves the page as before", () => {
  assert.equal(historyWrite({ current: null, wanted: HOME, first: true, fromPop: false }), "replace");
  // A reload whose saved work was gone: the old entry is corrected, not stacked on.
  assert.equal(historyWrite({ current: Q1, wanted: HOME, first: true, fromPop: false }), "replace");
});

test("a reload that restored the same step writes nothing", () => {
  assert.equal(historyWrite({ current: Q1, wanted: Q1, first: true, fromPop: false }), "none");
});

test("Back and Forward never add an entry; a step the flow clamped is corrected in place", () => {
  assert.equal(historyWrite({ current: Q0, wanted: Q0, first: false, fromPop: true }), "none");
  assert.equal(historyWrite({ current: { step: "post", q: 0 }, wanted: Q1, first: false, fromPop: true }), "replace");
});

test("an entry the flow never wrote (a link from another page) is taken over, not stacked on", () => {
  assert.equal(historyWrite({ current: null, wanted: DRAFT, first: false, fromPop: false }), "replace");
});

test("reads only a well-formed entry from history.state, beside the router's own keys", () => {
  assert.deepEqual(readHistoryEntry({ __NA: true, plainspoke: { step: "question", q: 2 } }, "plainspoke"), {
    step: "question",
    q: 2,
  });
  for (const state of [
    null,
    "home",
    { __NA: true },
    { plainspoke: null },
    { plainspoke: { step: "pricing", q: 0 } },
    { plainspoke: { step: "question", q: -1 } },
    { plainspoke: { step: "question", q: 1.5 } },
    { plainspoke: { step: "question" } },
  ]) {
    assert.equal(readHistoryEntry(state, "plainspoke"), null, JSON.stringify(state));
  }
});
