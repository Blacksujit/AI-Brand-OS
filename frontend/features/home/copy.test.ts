import assert from "node:assert/strict";
import { test } from "node:test";
import { firstLine, freePostsLine, greetingOf, HOME_COPY, isMonday, marginOf, planViewOf, voiceLines } from "@/features/home/copy";
import type { VoiceProfile } from "@/lib/voice/fingerprint";

test("margin: loading and unreadable counts guess no number", () => {
  assert.deepEqual(marginOf(undefined), { kind: "loading" });
  assert.deepEqual(marginOf(null), { kind: "unknown" });
});

test("margin: free shows one box per rewrite, used ones first", () => {
  const margin = marginOf({ plan: "free", remaining: 2, limit: 3 });
  assert.deepEqual(margin, { kind: "free", used: [true, false, false], summary: "2 of 3 left", label: "2 of 3 free posts left" });
});

test("margin: all used, and a count that went past the limit never draws more boxes", () => {
  const done = marginOf({ plan: "free", remaining: 0, limit: 3 });
  assert.equal(done.kind === "free" && done.summary, "All 3 used");
  assert.deepEqual(done.kind === "free" && done.used, [true, true, true]);
  const odd = marginOf({ plan: "free", remaining: 5, limit: 3 });
  assert.deepEqual(odd.kind === "free" && odd.used, [false, false, false]);
});

test("margin: a large free limit drops the boxes, keeps the line", () => {
  const margin = marginOf({ plan: "free", remaining: 40, limit: 50 });
  assert.deepEqual(margin.kind === "free" && margin.used, []);
  assert.equal(margin.kind === "free" && margin.summary, "40 of 50 left");
});

test("margin: Pro shows its last day (UTC) and posts left", () => {
  assert.deepEqual(marginOf({ plan: "pro", remaining: 186, limit: 200, expiresOn: "2027-01-17" }), {
    kind: "pro",
    line: "Pro until Sun 17 Jan · 186 of 200 posts left",
  });
  assert.deepEqual(marginOf({ plan: "pro", remaining: 9, limit: 200, expiresOn: null }), { kind: "pro", line: "Pro · 9 of 200 posts left" });
  assert.deepEqual(marginOf({ plan: "expired" }), { kind: "expired" });
});

test("plan view: an unreadable count with a code is neither Pro nor upsold", () => {
  assert.equal(planViewOf(undefined, false), "pending");
  assert.equal(planViewOf(null, true), "unknown");
  assert.equal(planViewOf(null, false), "free");
  assert.equal(planViewOf({ plan: "expired" }, true), "free");
  assert.equal(planViewOf({ plan: "pro", remaining: 1, limit: 200, expiresOn: null }, true), "pro");
});

const profile = (exemplars: string[], avgSentenceWords: number): VoiceProfile => ({
  version: 1,
  createdAt: "2026-12-18T00:00:00.000Z",
  exemplars,
  stats: { avgSentenceWords, sentenceCv: 0, shortLineRatio: 0, openers: [], signatureWords: [], avoidWords: [], usesEmDash: false },
});

test("voice: only lines the profile proves", () => {
  assert.deepEqual(voiceLines(null), []);
  assert.deepEqual(voiceLines(profile([], 12)), []);
  assert.deepEqual(voiceLines(profile(["a", "b", "c"], 11.6)), ["Learned from your 3 posts", "About 12 words a sentence"]);
  assert.deepEqual(voiceLines(profile(["a"], 0)), ["Learned from your 1 post"]);
  assert.deepEqual(voiceLines(profile(["a"], Number.NaN)), ["Learned from your 1 post"]);
});

test("first line: skips blank lines and cuts long ones at a word", () => {
  assert.equal(firstLine("\n\n  Month-end close took nine days.  \nNow four."), "Month-end close took nine days.");
  const long = `${"word ".repeat(30)}end`;
  const cut = firstLine(long);
  assert.ok(cut.endsWith("…"));
  assert.ok(cut.length <= 91);
  assert.ok(!cut.includes("wor…"));
  assert.equal(firstLine(""), "");
});

test("first visit: the free posts read as a sentence and never promise more", () => {
  assert.deepEqual(freePostsLine(3, 3), { count: "3 free posts", note: "They don't expire." });
  assert.deepEqual(freePostsLine(1, 1), { count: "1 free post", note: "It doesn't expire." });
  assert.deepEqual(freePostsLine(2, 3), { count: "2 of 3 free posts left", note: "They don't expire." });
  assert.deepEqual(freePostsLine(1, 3), { count: "1 of 3 free posts left", note: "It doesn't expire." });
  assert.deepEqual(freePostsLine(0, 3), { count: "All 3 free posts used", note: null });
});

test("greeting: never leaves a blank where a name would go", () => {
  assert.equal(greetingOf("Asha", true), "You're in, Asha.");
  assert.equal(greetingOf(null, true), "You're in.");
  assert.equal(greetingOf("Asha", false), "Back again, Asha.");
  assert.equal(greetingOf(null, false), null);
});

test("Monday is the author's Monday", () => {
  // 21 Dec 2026 is a Monday. 20:00 UTC Sunday 20 Dec is already Monday in Kolkata.
  assert.equal(isMonday(new Date("2026-12-21T09:00:00Z"), "UTC"), true);
  assert.equal(isMonday(new Date("2026-12-20T20:00:00Z"), "UTC"), false);
  assert.equal(isMonday(new Date("2026-12-20T20:00:00Z"), "Asia/Kolkata"), true);
});

test("margin: the Pro line names card only when Gumroad checkout is on", () => {
  assert.equal(HOME_COPY.margin.more(149, true), "Pro is ₹149 for 30 days, paid once by card or UPI. It never renews by itself.");
  assert.equal(HOME_COPY.margin.more(149, false), "Pro is ₹149 for 30 days, paid once by UPI. It never renews by itself.");
});
