// Run: node --import ./test/alias.mjs --test features/bird/ink.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inkPath, scribblePoints, strikePoints } from "@/features/bird/ink";
import { marginNote } from "@/features/bird/marginNote";
import { act, StepQueue, wait } from "@/features/bird/steps";

const box = { x: 100, y: 40, w: 180, h: 24 };

test("a strike covers the whole phrase and stays on its line", () => {
  const points = strikePoints(box);
  const xs = points.map(([x]) => x);
  assert.ok(Math.min(...xs) <= box.x && Math.max(...xs) >= box.x + box.w);
  for (const [, y] of points) assert.ok(y > box.y && y < box.y + box.h);
});

test("ink is a closed shape even for a very short word, and a scribble for a very thin sheet", () => {
  assert.match(inkPath(strikePoints({ ...box, w: 2 }), 7, 8), /^M.* Z$/);
  assert.match(inkPath(scribblePoints({ ...box, w: 1 }, 0), 3), /^M.* Z$/);
  assert.equal(inkPath([], 7), "");
});

test("steps run in order, one at a time", () => {
  const seen: string[] = [];
  const queue = new StepQueue();
  queue.load([act(() => seen.push("a")), wait(0.05), act(() => seen.push("b"))]);
  queue.run(0.01);
  queue.run(0.01);
  assert.deepEqual(seen, ["a"]);
  for (let i = 0; i < 10; i++) queue.run(0.01);
  assert.deepEqual(seen, ["a", "b"]);
  assert.ok(queue.done);
});

test("finishing early still does everything that was left, once", () => {
  const seen: string[] = [];
  const queue = new StepQueue();
  queue.load([act(() => seen.push("a")), wait(5), act(() => seen.push("b"))]);
  queue.run(0.01);
  queue.finish();
  queue.finish();
  assert.deepEqual(seen, ["a", "b"]);
});

test("the margin note is the question's own word when that word can stand alone", () => {
  assert.equal(marginNote("What made it 4 days, not 9?"), "what?");
  assert.equal(marginNote("  who did the work?"), "who?");
  assert.equal(marginNote("How’d the team react?"), "how?");
  assert.equal(marginNote("Did anything go wrong?"), "how so?");
  assert.equal(marginNote("¿Qué pasó?"), "how so?");
  assert.equal(marginNote(""), "how so?");
});

test("every colour the bird is drawn in exists in globals.css", () => {
  const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");
  const css = read("../../app/globals.css");
  const used = new Set([...(read("./BirdArt.tsx") + read("./birdStage.ts")).matchAll(/var\((--[\w-]+)\)/g)].map((found) => found[1]));
  assert.ok(used.size >= 5, "the colours were not read");
  for (const name of used) assert.ok(css.includes(`${name}: `), `${name} is not defined`);
});
