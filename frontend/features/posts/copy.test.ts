import assert from "node:assert/strict";
import { test } from "node:test";
import { recentPostMeta } from "@/features/posts/copy";
import type { RecentPost } from "@/lib/posts/recent";

const base: RecentPost = {
  id: "r-1",
  at: "2026-12-18T09:30:00.000Z",
  post: "A post.",
  claims: 6,
  traced: 6,
  channels: ["linkedin"],
};

test("every claim traced reads as one phrase", () => {
  assert.equal(recentPostMeta(base, "UTC"), "Fri 18 Dec · LinkedIn · every claim traced");
});

test("partly traced says how many of how many", () => {
  assert.equal(recentPostMeta({ ...base, claims: 5, traced: 4 }, "UTC"), "Fri 18 Dec · LinkedIn · 4 of 5 claims traced");
});

test("one claim is singular", () => {
  assert.equal(recentPostMeta({ ...base, claims: 1, traced: 0 }, "UTC"), "Fri 18 Dec · LinkedIn · 0 of 1 claim traced");
});

test("a post with no claims does not pretend to be traced", () => {
  assert.equal(recentPostMeta({ ...base, claims: 0, traced: 0 }, "UTC"), "Fri 18 Dec · LinkedIn · no claims to trace");
});

test("every channel written is named, in order", () => {
  assert.equal(
    recentPostMeta({ ...base, channels: ["linkedin", "x", "threads"] }, "UTC"),
    "Fri 18 Dec · LinkedIn, X, Threads · every claim traced",
  );
});

test("the day is the author's own day, not UTC's", () => {
  assert.match(recentPostMeta({ ...base, at: "2026-12-18T20:00:00.000Z" }, "Asia/Kolkata"), /^Sat 19 Dec/);
});
