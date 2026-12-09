// Run: node --test lib/voice/genericness.test.ts  (Node >= 22.18 strips types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreGenericness } from "./genericness.ts";

const LEXICON = ["delve", "game-changer", "thrilled to announce", "journey"];

test("plain specific text scores human", () => {
  const report = scoreGenericness(
    "Shipped v0.4 today. Cold start went from 2.1s to 340ms after we dropped the ORM. Took 3 weekends.",
    LEXICON,
  );
  assert.equal(report.score, 0);
  assert.equal(report.verdict, "human");
});

test("cliches and hashtags score generic", () => {
  const report = scoreGenericness(
    "Thrilled to announce our game-changer! Let's delve into this journey — together. #ai #startup #growth #build",
    LEXICON,
  );
  const labels = report.signals.map((s) => s.label);
  assert.ok(labels.includes("Stock AI phrases"));
  assert.ok(labels.includes("Hashtag pile"));
  assert.ok(labels.includes("Em dashes"));
  assert.equal(report.signals[0].hits.length, 4);
  assert.equal(report.verdict, "generic");
});

test("phrase match respects word boundaries", () => {
  const report = scoreGenericness("The journeyman delved nothing.", ["journey", "delve"]);
  assert.equal(report.signals.length, 0);
});

test("phrases ending in punctuation still match", () => {
  const report = scoreGenericness("AI will replace juniors. Agree?", ["agree?"]);
  assert.deepEqual(report.signals[0].hits, ["agree?"]);
});

test("score is capped at 100", () => {
  const many = Array.from({ length: 20 }, (_, i) => `w${i}`);
  const text = `${many.join(" ")} — — — — — #a #b #c\n🚀 x\n🔥 y`;
  const report = scoreGenericness(text, many);
  assert.ok(report.score <= 100);
});

test("a rank or year like #1 or #2024 is not a hashtag", () => {
  const report = scoreGenericness("We made it to #1 on launch day. See you in #2024 and #2025 and #3.", LEXICON);
  assert.ok(!report.signals.some((s) => s.label === "Hashtag pile"));
  const piled = scoreGenericness("Out now. #1 #AI #founders #builder", LEXICON);
  const pile = piled.signals.find((s) => s.label === "Hashtag pile");
  assert.deepEqual(pile?.hits, ["#AI", "#founders", "#builder"]);
});
