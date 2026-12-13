import { test } from "node:test";
import assert from "node:assert/strict";
import { activeStage, STAGE_MS } from "@/lib/flow/stages";

test("starts on the first stage", () => assert.equal(activeStage(0, 3), 0));
test("moves down one stage per interval", () => {
  assert.equal(activeStage(STAGE_MS - 1, 3), 0);
  assert.equal(activeStage(STAGE_MS, 3), 1);
  assert.equal(activeStage(STAGE_MS * 2, 3), 2);
});
test("holds on the last stage however long the wait runs", () => assert.equal(activeStage(10 * 60_000, 3), 2));
test("a negative clock or an empty list stays at zero", () => {
  assert.equal(activeStage(-5, 3), 0);
  assert.equal(activeStage(9000, 0), 0);
});
