// Run: node --import ./test/alias.mjs --test lib/roast/wording.test.ts
// Spec 028 A: the roast never calls a person's post AI. It says "generic" or "stock phrases".
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreBand } from "./band.ts";
import { shareText } from "./share.ts";
import { slopReport } from "./score.ts";
import { FALLBACK_ROAST_COPY, ROAST_NO_AI_RULE, ROAST_SYSTEM_PROMPT } from "../prompts/roast.ts";

const AI_WORDS = /\b(AI|bots?|robots?|robotic|ChatGPT|machine-written)\b|🤖/i;

function assertNoAiWords(text: string, where: string): void {
  assert.doesNotMatch(text, AI_WORDS, `${where} calls the post AI: ${text}`);
}

test("roast system prompt frames posts as generic, and bans AI words outside its own rule", () => {
  assert.ok(ROAST_SYSTEM_PROMPT.includes(ROAST_NO_AI_RULE), "the no-AI rule is in the prompt");
  assertNoAiWords(ROAST_SYSTEM_PROMPT.replace(ROAST_NO_AI_RULE, ""), "system prompt");
});

test("fallback roast lines and headlines never mention AI", () => {
  const { lines, cleanLines, cleanHeadline, headlines } = FALLBACK_ROAST_COPY;
  for (const [label, line] of Object.entries(lines)) {
    assertNoAiWords(label, "detector label");
    assertNoAiWords(line, `fallback line for ${label}`);
  }
  for (const line of cleanLines) assertNoAiWords(line, "clean line");
  assertNoAiWords(cleanHeadline, "clean headline");
  for (const headline of Object.values(headlines)) assertNoAiWords(headline, "fallback headline");
});

test("score bands never mention AI, in title or emoji", () => {
  for (const score of [0, 20, 45, 70, 100]) {
    const band = scoreBand(score);
    assertNoAiWords(`${band.title} ${band.emoji}`, `band ${band.key}`);
  }
});

test("detector labels sent to the model and shown in Studio never mention AI", () => {
  const report = slopReport("I'm thrilled to announce a game-changer. Let's delve into this journey. #ai #growth #leadership #success #mindset");
  assert.ok(report.signals.length > 0, "fixture triggers signals");
  for (const signal of report.signals) assertNoAiWords(signal.label, "detector label");
});

test("share text keeps the score and headline, without the robot emoji", () => {
  const text = shareText(95, "Reads like a template.");
  assert.ok(text.includes("95/100"));
  assert.ok(text.includes("\"Reads like a template.\""));
  assertNoAiWords(text, "share text");
});
