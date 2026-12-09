// Run: node --import ./test/alias.mjs --test lib/judge/merge.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { judgedScore, mergePhrases } from "./merge.ts";

test("the score stays inside the label's range", () => {
  assert.equal(judgedScore({ label: "specific", score: 60 }), 19);
  assert.equal(judgedScore({ label: "generic", score: 10 }), 45);
  assert.equal(judgedScore({ label: "mixed", score: 30 }), 30);
});

test("a judge span already held by a rule phrase is not added twice", () => {
  assert.deepEqual(mergePhrases(["game-changer"], [{ text: "Game-Changer" }, { text: "we are thrilled" }]), [
    "game-changer",
    "we are thrilled",
  ]);
});

test("no rule phrases: the judge's spans are all there is", () => {
  assert.deepEqual(mergePhrases([], [{ text: "a" }]), ["a"]);
});
