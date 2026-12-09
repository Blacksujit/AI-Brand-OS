// Run: node --test eval/metrics.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { flipShare, report, ruleLabel, spansOverlap, verdict, type Labelled, type Prediction } from "./metrics.ts";

const truth: Labelled[] = [
  { id: "a", label: "generic", struck: ["game-changer", "let that sink in"] },
  { id: "b", label: "specific", struck: [] },
];

test("ruleLabel uses the band cut points", () => {
  assert.deepEqual([0, 19, 20, 44, 45, 90].map(ruleLabel), ["specific", "specific", "mixed", "mixed", "generic", "generic"]);
});

test("spans agree when one holds the other, ignoring case and spacing", () => {
  assert.ok(spansOverlap("Game-Changer", "a game-changer for us"));
  assert.ok(!spansOverlap("synergy", "game-changer"));
  assert.ok(!spansOverlap("", "x"));
});

test("report counts agreement, precision and recall", () => {
  const predictions: Prediction[] = [
    { id: "a", label: "generic", spans: ["game-changer", "journey"] },
    { id: "b", label: "mixed", spans: [] },
  ];
  const r = report(truth, predictions);
  assert.equal(r.agreement, 0.5);
  assert.equal(r.precision, 0.5);
  assert.equal(r.recall, 0.5);
  assert.deepEqual(r.wrong, ["b: said mixed, labelled specific"]);
});

test("report refuses a missing prediction instead of scoring it as right", () => {
  assert.throws(() => report(truth, [{ id: "a", label: "generic", spans: [] }]), /No prediction for post b/);
});

test("flipShare is the share of posts whose label changed between runs", () => {
  const run1: Prediction[] = [{ id: "a", label: "generic", spans: [] }, { id: "b", label: "mixed", spans: [] }];
  const run2: Prediction[] = [{ id: "a", label: "generic", spans: [] }, { id: "b", label: "specific", spans: [] }];
  assert.equal(flipShare([run1, run2]), 0.5);
  assert.equal(flipShare([run1, run1]), 0);
});

test("verdict ships only with a 15 point gain and at most 10% flips", () => {
  const base = { posts: 10, precision: 1, recall: 1, wrong: [] };
  assert.equal(verdict({ ...base, agreement: 0.5 }, { ...base, agreement: 0.65 }, 0.1).ship, true);
  assert.equal(verdict({ ...base, agreement: 0.5 }, { ...base, agreement: 0.6 }, 0).ship, false);
  assert.equal(verdict({ ...base, agreement: 0.5 }, { ...base, agreement: 0.9 }, 0.2).ship, false);
});
