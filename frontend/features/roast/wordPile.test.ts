// Run: node --import ./test/alias.mjs --test features/roast/wordPile.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallPlan, WordPile, type WordBox } from "./wordPile.ts";

const words = (count: number): WordBox[] => Array.from({ length: count }, (_, i) => ({ x: 20 + (i % 4) * 70, y: 20 + Math.floor(i / 4) * 32, w: 60, h: 20 }));

test("the bird visits the first four marks; every mark's words fall while there is room", () => {
  const plan = fallPlan([5, 2, 1, 1, 3]);
  assert.deepEqual(plan.map((mark) => mark.visited), [true, true, true, true, false]);
  assert.ok(plan.every((mark) => mark.falls));
});

test("a mark falls whole or stays; a shorter one after it can still fall", () => {
  assert.deepEqual(fallPlan([20, 5, 4, 1]).map((mark) => mark.falls), [true, false, true, false]);
  assert.deepEqual(fallPlan([60]), [{ visited: true, falls: false }]);
  assert.deepEqual(fallPlan([0]), [{ visited: true, falls: false }]);
  assert.deepEqual(fallPlan([]), []);
});

test("a full pile comes to rest inside a phone's sheet, near its floor", () => {
  const [width, height] = [340, 600];
  const boxes = words(24);
  const pile = new WordPile(width, height);
  const shifts = pile.drop(boxes);
  pile.settle();
  assert.ok(pile.resting());
  shifts.forEach((shift, i) => {
    const box = boxes[i] as WordBox;
    const { x, y } = shift();
    const centre = { x: box.x + box.w / 2 + x, y: box.y + box.h / 2 + y };
    assert.ok(centre.x > 0 && centre.x < width, `word ${i} left the sheet sideways: ${centre.x}`);
    assert.ok(centre.y > height - 120 && centre.y < height, `word ${i} stopped at ${centre.y} of ${height}`);
  });
});

test("the same words always fall the same way", () => {
  const run = () => {
    const pile = new WordPile(340, 400);
    const shifts = pile.drop(words(8));
    pile.settle();
    return shifts.map((shift) => shift());
  };
  assert.deepEqual(run(), run());
});

test("an empty pile is at rest, and a new drop wakes it", () => {
  const pile = new WordPile(340, 400);
  assert.ok(pile.resting());
  pile.drop(words(1));
  assert.ok(!pile.resting());
});
