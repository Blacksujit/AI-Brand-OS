// Run: node --test lib/voice/fingerprint.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { coefficientOfVariation, findCliches, scoreGenericness, sentenceLengths } from "./genericness.ts";
import {
  buildVoiceProfile,
  parseVoiceProfile,
  promptExemplars,
  voiceBaseline,
  voicePostsProblem,
  type VoiceMetrics,
} from "./fingerprint.ts";

const LEXICON = ["thrilled to announce", "game-changer", "let that sink in"];
const METRICS: VoiceMetrics = {
  sentenceLengths,
  variation: coefficientOfVariation,
  cliches: (text) => findCliches(text, LEXICON),
  genericScore: (text) => scoreGenericness(text, LEXICON).score,
  stopwords: new Set(["that", "this", "with", "from", "have", "were"]),
};
const NOW = "2026-12-05T10:00:00.000Z";

const POSTS = [
  "Shipped the invoice export today. Took 3 weekends.\n\nClients kept asking for CSV. Now they have it.",
  "Shipped a fix for the invoice totals. Rounding was off by one paisa.\n\nTwo clients noticed before we did. Embarrassing, but cheap to fix.",
  "Thrilled to announce our new clients page. It is a game-changer.\n\nLet that sink in.",
];

test("profile keeps trimmed posts as exemplars and stamps version and time", () => {
  const profile = buildVoiceProfile(["  " + POSTS[0] + "\n", POSTS[1]!], NOW, METRICS);
  assert.equal(profile.version, 1);
  assert.equal(profile.createdAt, NOW);
  assert.deepEqual(profile.exemplars, [POSTS[0], POSTS[1]]);
});

test("signature words are words shared by at least two posts, stopwords and short words excluded", () => {
  const { stats } = buildVoiceProfile(POSTS, NOW, METRICS);
  assert.ok(stats.signatureWords.includes("shipped"));
  assert.ok(stats.signatureWords.includes("invoice"));
  assert.ok(stats.signatureWords.includes("clients"));
  assert.ok(!stats.signatureWords.includes("that"));
  assert.ok(!stats.signatureWords.includes("took"), "used in one post only");
  assert.ok(stats.signatureWords.every((word) => word.length >= 4));
});

test("signature words rank by how many posts use them", () => {
  const { stats } = buildVoiceProfile(POSTS, NOW, METRICS);
  assert.equal(stats.signatureWords[0], "clients");
});

test("openers are the first three words of each post, unique", () => {
  const { stats } = buildVoiceProfile([POSTS[0]!, POSTS[0]!, POSTS[2]!], NOW, METRICS);
  assert.deepEqual(stats.openers, ["Shipped the invoice", "Thrilled to announce"]);
});

test("avoid words are the author's own cliche hits", () => {
  const { stats } = buildVoiceProfile(POSTS, NOW, METRICS);
  assert.deepEqual([...stats.avoidWords].sort(), ["game-changer", "let that sink in", "thrilled to announce"]);
});

test("rhythm stats: average sentence words, variation, short lines, em dash", () => {
  const { stats } = buildVoiceProfile(["One two three.\nOne two three four five six seven.","Short line here.\nAnother — short one."], NOW, METRICS);
  assert.ok(stats.avgSentenceWords > 0);
  assert.ok(stats.sentenceCv > 0);
  assert.equal(stats.shortLineRatio, 1);
  assert.equal(stats.usesEmDash, true);
  const plain = buildVoiceProfile([POSTS[0]!, POSTS[1]!], NOW, METRICS);
  assert.equal(plain.stats.usesEmDash, false);
});

test("prompt exemplars are the least generic posts, at most n", () => {
  const profile = buildVoiceProfile(POSTS, NOW, METRICS);
  const picked = promptExemplars(profile, METRICS, 2);
  assert.equal(picked.length, 2);
  assert.ok(!picked.includes(POSTS[2]!), "the cliche post is the most generic");
});

test("baseline is the rounded mean generic score; null without exemplars", () => {
  const scores = POSTS.map((post) => METRICS.genericScore(post));
  const mean = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  assert.equal(voiceBaseline(POSTS, METRICS), mean);
  assert.equal(voiceBaseline([], METRICS), null);
});

test("posts problem: too few, too short, too many", () => {
  assert.equal(voicePostsProblem([POSTS[0]!], 3), "tooFew");
  assert.equal(voicePostsProblem([POSTS[0]!, "too short"], 3), "tooShort");
  assert.equal(voicePostsProblem([...POSTS, POSTS[0]!], 3), "tooMany");
  assert.equal(voicePostsProblem([POSTS[0]!, "   ", POSTS[1]!], 3), null, "blank slots are ignored");
});

test("parseVoiceProfile round-trips a profile and rejects bad data", () => {
  const profile = buildVoiceProfile(POSTS, NOW, METRICS);
  assert.deepEqual(parseVoiceProfile(JSON.parse(JSON.stringify(profile))), profile);
  assert.equal(parseVoiceProfile(null), null);
  assert.equal(parseVoiceProfile({ ...profile, version: 2 }), null);
  assert.equal(parseVoiceProfile({ ...profile, exemplars: "nope" }), null);
  assert.equal(parseVoiceProfile({ ...profile, stats: { ...profile.stats, openers: [1] } }), null);
});
