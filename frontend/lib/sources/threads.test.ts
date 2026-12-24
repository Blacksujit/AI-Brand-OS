// Run: node --import ./test/alias.mjs --test lib/sources/threads.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { laneOffset, loosePath, threadPath, threadShape } from "./threads.ts";

test("lanes match the drawing for a few cards and stay inside the sheet's margin for many", () => {
  assert.deepEqual([0, 1, 2].map((i) => laneOffset(i, 3)), [8, 20, 32]);
  assert.equal(laneOffset(0, 1), 8);
  for (const count of [2, 5, 12, 40]) {
    const lanes = Array.from({ length: count }, (_, i) => laneOffset(i, count));
    assert.ok(lanes.every((lane, i) => i === 0 || lane > lanes[i - 1]!), `${count} lanes keep their order`);
    assert.ok(Math.max(...lanes) <= 50, `${count} lanes fit`);
  }
});

test("a thread starts at the line's dot and ends at the card's, across the page and down a lane", () => {
  assert.match(threadPath({ x: 517, y: 46 }, { x: 664, y: 46 }), /^M517 46 Q590\.5 \S+ 664 46$/);
  assert.match(threadPath({ x: 517, y: 400 }, { x: 664, y: 46 }), /^M517 400 Q.* 664 46$/);
  assert.match(threadPath({ x: 330, y: 20 }, { x: 330, y: 620 }), /^M330 20 C.* 330 620$/);
});

test("a swinging thread keeps its ends and, once still, is the resting one", () => {
  for (const [from, to] of [[{ x: 517, y: 46 }, { x: 664, y: 46 }], [{ x: 330, y: 20 }, { x: 330, y: 620 }]] as const) {
    const swinging = threadPath(from, to, threadShape(from, to), { x: 12, y: -9 });
    assert.notEqual(swinging, threadPath(from, to));
    assert.ok(swinging.startsWith(`M${from.x} ${from.y} `) && swinging.endsWith(` ${to.x} ${to.y}`));
    assert.equal(threadPath(from, to, threadShape(from, to), { x: 0, y: 0 }), threadPath(from, to));
  }
});

test("a loose thread hangs from its line", () => {
  assert.equal(loosePath({ x: 10, y: 20 }, 48), "M10 20 L11 68");
});
