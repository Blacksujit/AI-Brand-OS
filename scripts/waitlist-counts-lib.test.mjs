import assert from "node:assert/strict";
import test from "node:test";
import { countByWeek, formatCounts, weekStart } from "./waitlist-counts-lib.mjs";

test("weekStart gives the Monday of the week, UTC, and handles Sunday", () => {
  assert.equal(weekStart("2026-12-14T10:00:00Z"), "2026-12-14");
  assert.equal(weekStart("2026-12-13T23:59:00Z"), "2026-12-07");
  assert.equal(weekStart("not a date"), null);
});

test("countByWeek groups by week and source, newest week first, bad dates skipped, empty source is web", () => {
  const counts = countByWeek([
    { source: "li-post-1", created_at: "2026-12-14T01:00:00Z" },
    { source: "li-post-1", created_at: "2026-12-15T01:00:00Z" },
    { source: null, created_at: "2026-12-14T02:00:00Z" },
    { source: "web", created_at: "2026-12-08T02:00:00Z" },
    { source: "x", created_at: "garbage" },
  ]);
  assert.deepEqual(counts, [
    { week: "2026-12-14", source: "li-post-1", count: 2 },
    { week: "2026-12-14", source: "web", count: 1 },
    { week: "2026-12-07", source: "web", count: 1 },
  ]);
});

test("formatCounts says so when empty and totals otherwise", () => {
  assert.equal(formatCounts([]), "No signups yet.");
  assert.match(formatCounts([{ week: "2026-12-14", source: "web", count: 3 }]), /Total: 3$/);
});
