// Run: node --import ./test/alias.mjs --test lib/posts/weeks.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { isFirstWeek, weeksWritten, WEEK_BOXES } from "@/lib/posts/weeks";

/** Local time, as the author's own calendar shows it. December 2026: the 21st is a Monday. */
const day = (d: number, hour = 12): Date => new Date(2026, 11, d, hour);
const posts = (...dates: Date[]): { at: string }[] => dates.map((date) => ({ at: date.toISOString() }));
const NOW = day(24);

test("no posts: nothing written, the first box is the one to write", () => {
  assert.deepEqual(weeksWritten([], NOW), { count: 0, thisWeek: false, boxes: ["now", "ahead", "ahead", "ahead", "ahead", "ahead"] });
});

test("two posts in one week are one week", () => {
  const weeks = weeksWritten(posts(day(22), day(23)), NOW);
  assert.equal(weeks.count, 1);
  assert.equal(weeks.thisWeek, true);
});

test("a week runs from Monday to Sunday", () => {
  assert.equal(weeksWritten(posts(day(21, 0)), day(27, 23)).thisWeek, true);
  assert.equal(weeksWritten(posts(day(20, 23)), day(21, 0)).thisWeek, false);
});

test("a week that crosses the new year is still one week", () => {
  const weeks = weeksWritten(posts(day(31), new Date(2027, 0, 2, 12)), new Date(2027, 0, 3, 12));
  assert.deepEqual([weeks.count, weeks.thisWeek], [1, true]);
});

test("a missed week leaves no gap in the row", () => {
  assert.deepEqual(weeksWritten(posts(day(1), day(16)), NOW).boxes.slice(0, 3), ["written", "written", "now"]);
});

test("a full row keeps a box for this week until it is written", () => {
  const long = Array.from({ length: 9 }, (_, i) => new Date(2026, 11, 17 - i * 7, 12));
  const before = weeksWritten(posts(...long), NOW);
  assert.equal(before.count, 9);
  assert.deepEqual(before.boxes.slice(-2), ["written", "now"]);
  const after = weeksWritten(posts(NOW, ...long), NOW);
  assert.deepEqual(after.boxes, Array(WEEK_BOXES).fill("written"));
});

test("a first week is claimed only when nothing says there was one before", () => {
  const first = weeksWritten(posts(day(23)), NOW);
  assert.equal(isFirstWeek(first, 1, 1), true);
  // Free posts used on another device: this one lists fewer than the account wrote.
  assert.equal(isFirstWeek(first, 1, 2), false);
  // A Pro code says nothing about earlier weeks.
  assert.equal(isFirstWeek(first, 1, null), false);
  assert.equal(isFirstWeek(weeksWritten(posts(day(16), day(23)), NOW), 2, 2), false);
  assert.equal(isFirstWeek(weeksWritten(posts(day(16)), NOW), 1, 1), false);
});
