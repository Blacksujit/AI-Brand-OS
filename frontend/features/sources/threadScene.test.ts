// Run: node --import ./test/alias.mjs --test features/sources/threadScene.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { carriedThreads } from "./threadScene.ts";

const to = { x: 1, y: 1 };

test("the bird carries one thread for each of the first four lines, in reading order", () => {
  const threads = [5, 2, 0, 2, 1, 3, 4].map((line, id) => ({ id, line, to }));
  assert.deepEqual(carriedThreads(threads).map(({ line }) => line), [0, 1, 2, 3]);
});

test("a thread that hangs loose is never carried", () => {
  assert.deepEqual(carriedThreads([{ line: 0, to: null }, { line: 1, to }]).map(({ line }) => line), [1]);
  assert.deepEqual(carriedThreads([]), []);
});
