// Run: npm test. The score with the real word lists (spec 008).
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackRoast } from "./core.ts";
import { markablePhrases, markupSegments } from "./markup.ts";
import { slopReport } from "./score.ts";
import { fallbackQuestions } from "../fix/core.ts";
import { FALLBACK_QUESTION_COPY } from "../prompts/fix.ts";
import { FALLBACK_ROAST_COPY } from "../prompts/roast.ts";
import { AI_CLICHE_LEXICON } from "../voice/lexicon.ts";
import { DEFAULT_VOICE_METRICS } from "../voice/metrics.ts";
import { COMMON_SAYINGS } from "../voice/sayings.ts";

const FOUNDER_POST =
  "I used to believe that the customer is always right. I don't any more. Some customers cost more than they pay. Always follow your passion and the money will follow.";

const marksIn = (post: string): string[] =>
  markupSegments(post, markablePhrases(slopReport(post).signals))
    .filter((segment) => segment.marked)
    .map((segment) => segment.text);

test("a saying is counted and struck; the belief the author rejects is not (US1 #1, #3)", () => {
  assert.equal(slopReport(FOUNDER_POST).score, 8);
  assert.deepEqual(marksIn(FOUNDER_POST), ["follow your passion and the money will follow"]);
});

test("the test posts that wrongly scored 0 no longer do (SC-001)", () => {
  for (const post of [
    "Consistency is key in sales. Follow up within 24 hours. Success is a marathon, not a sprint.",
    "We need a part-time accountant in Indore. Teamwork makes the dream work.",
    "Failure is the best teacher. I shut down my studio in August. Never give up on your dreams.",
  ]) {
    assert.ok(slopReport(post).score > 0, post);
  }
});

test("posts without a saying keep their score (US1 #2)", () => {
  assert.equal(slopReport("Shipped v0.4 today. Cold start went from 2.1s to 340ms. Took 3 weekends.").score, 0);
  assert.equal(slopReport("Excited to share our checklist. It's a total game-changer.").score, 16);
});

test("sayings add at most 24 points (FR-002)", () => {
  const report = slopReport(`${COMMON_SAYINGS.slice(0, 6).join(". ")}. 1`);
  assert.equal(report.signals.find((signal) => signal.label === "Common sayings")?.points, 24);
});

test("curly and straight apostrophes score and mark the same (US1 #4)", () => {
  const straight = "It's not just a tool. Here's the thing. Rome wasn't built in a day.";
  const curly = straight.replaceAll("'", "’");
  assert.equal(slopReport(straight).score, 24);
  assert.equal(slopReport(curly).score, 24);
  assert.deepEqual(marksIn(curly), ["It’s not just", "Here’s the thing", "Rome wasn’t built in a day"]);
});

test("no list entry can be counted twice for the same words (ADR-003)", () => {
  for (const saying of COMMON_SAYINGS) {
    assert.equal(saying, saying.toLowerCase());
    assert.ok(!saying.includes("’"), `${saying}: write it with a straight apostrophe`);
    assert.ok(saying.trim().split(/\s+/).length >= 3, `${saying}: too short to be a saying`);
    const inside = [...AI_CLICHE_LEXICON, ...COMMON_SAYINGS].filter((other) => other !== saying && saying.includes(other));
    assert.deepEqual(inside, [], saying);
  }
  assert.equal(new Set(COMMON_SAYINGS).size, COMMON_SAYINGS.length);
});

test("the voice measures use the same score and know sayings (FR-005)", () => {
  assert.equal(DEFAULT_VOICE_METRICS.genericScore(FOUNDER_POST), slopReport(FOUNDER_POST).score);
  assert.deepEqual(DEFAULT_VOICE_METRICS.cliches(FOUNDER_POST), ["follow your passion and the money will follow"]);
});

test("the standard roast names the saying and doesn't call the post clean (FR-006)", () => {
  const roast = fallbackRoast(slopReport(FOUNDER_POST), "human", FALLBACK_ROAST_COPY);
  assert.match(roast.lines[0] ?? "", /follow your passion and the money will follow/);
  assert.doesNotMatch(roast.headline, /annoyingly clean/i);
});

test("the standard roast at 0 claims only what was checked (US2 #2)", () => {
  const clean = fallbackRoast(slopReport("We moved the Hubli depot on Friday. It took 9 trucks."), "human", FALLBACK_ROAST_COPY);
  assert.equal(clean.headline, FALLBACK_ROAST_COPY.cleanHeadline);
  assert.doesNotMatch([clean.headline, ...clean.lines].join(" "), /human was here|specific enough|annoyingly/i);
});

test("the standard questions ask about a saying, quoted as typed (FR-006)", () => {
  const curly = "Rome wasn’t built in a day. We opened the second shop in May.";
  const [first] = fallbackQuestions(curly, slopReport(curly), FALLBACK_QUESTION_COPY);
  assert.deepEqual([first?.quote, first?.ask], ["Rome wasn’t built in a day", FALLBACK_QUESTION_COPY.cliche]);
});
