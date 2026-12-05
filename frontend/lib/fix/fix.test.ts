// Run: node --test lib/fix/fix.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackQuestions, FixParseError, paragraphCount, parseChannelDrafts, parseQuestions, parseRewrite, unsupportedNumbers, type FallbackQuestionCopy } from "./core.ts";
import type { GenericnessReport } from "../voice/genericness.ts";

const POST =
  "Thrilled to announce our new release! It is a game-changer for teams. We worked hard on performance and the results speak for themselves.";

const COPY: FallbackQuestionCopy = {
  cliche: "What actually happened here, in one concrete detail?",
  numbers: "What's the one number that proves it?",
  generic: ["Who was this for, and what changed for them?", "What broke or surprised you along the way?"],
};

function report(signals: GenericnessReport["signals"]): GenericnessReport {
  return { score: 50, verdict: "generic", signals };
}

test("parseQuestions keeps only questions whose quote is in the post, max 3", () => {
  const raw = `\`\`\`json
{"questions":[
  {"quote":"thrilled to announce","ask":"What exactly shipped?"},
  {"quote":"not in the post","ask":"Dropped"},
  {"quote":"game-changer","ask":"Changed what, for whom?"},
  {"quote":"worked hard on performance","ask":"How slow was it before?"},
  {"quote":"the results speak","ask":"Fourth one is cut"}
]}
\`\`\``;
  const questions = parseQuestions(raw, POST);
  assert.equal(questions.length, 3);
  assert.deepEqual(
    questions.map((q) => q.quote),
    ["Thrilled to announce", "game-changer", "worked hard on performance"],
  );
  assert.deepEqual(
    questions.map((q) => q.id),
    ["q1", "q2", "q3"],
  );
});

test("parseQuestions throws when nothing usable survives", () => {
  assert.throws(() => parseQuestions("no json here", POST), FixParseError);
  assert.throws(() => parseQuestions('{"questions":[{"quote":"absent","ask":"x"}]}', POST), FixParseError);
});

test("parseQuestions clips long asks", () => {
  const ask = "a".repeat(400);
  const [question] = parseQuestions(JSON.stringify({ questions: [{ quote: "game-changer", ask }] }), POST);
  assert.ok(question && question.ask.length <= 140);
});

test("fallbackQuestions anchors to cliche hits, then fills to at least two", () => {
  const questions = fallbackQuestions(
    POST,
    report([{ label: "Stock AI phrases", hits: ["thrilled to announce"], points: 8 }]),
    COPY,
  );
  assert.ok(questions.length >= 2 && questions.length <= 3);
  assert.equal(questions[0]?.quote, "Thrilled to announce");
  assert.equal(questions[0]?.ask, COPY.cliche);
  for (const q of questions) assert.ok(POST.includes(q.quote), `quote "${q.quote}" must be in the post`);
  assert.equal(new Set(questions.map((q) => q.quote)).size, questions.length);
});

test("fallbackQuestions never asks the same question twice", () => {
  const questions = fallbackQuestions(
    POST,
    report([{ label: "Stock AI phrases", hits: ["thrilled to announce", "game-changer"], points: 16 }]),
    COPY,
  );
  assert.ok(questions.length >= 2);
  assert.equal(new Set(questions.map((q) => q.ask)).size, questions.length);
});

test("fallbackQuestions asks for a number when the post has none", () => {
  const questions = fallbackQuestions(POST, report([{ label: "No concrete numbers", hits: [], points: 10 }]), COPY);
  assert.ok(questions.some((q) => q.ask === COPY.numbers));
});

test("parseRewrite extracts the post and rejects junk", () => {
  assert.equal(parseRewrite('{"post":"  We cut p95 from 900ms to 120ms.  "}'), "We cut p95 from 900ms to 120ms.");
  assert.throws(() => parseRewrite('{"post":""}'), FixParseError);
  assert.throws(() => parseRewrite("nope"), FixParseError);
});

test("unsupportedNumbers flags numbers not in any source", () => {
  const sources = ["We made it faster.", "p95 went from 900ms to 120ms for 1,200 users"];
  assert.deepEqual(unsupportedNumbers("p95: 900ms → 120ms for 1200 users.", sources), []);
  assert.deepEqual(unsupportedNumbers("p95 dropped 87% for 1,200 users in 3 weeks.", sources), ["87%", "3"]);
});

test("unsupportedNumbers ignores list markers", () => {
  assert.deepEqual(unsupportedNumbers("1. Faster builds\n2) Fewer flakes", ["faster builds, fewer flakes"]), []);
});

test("parseChannelDrafts reads strings and arrays, drops blanks, and skips missing channels", () => {
  const raw = `{"post":"LinkedIn text","x":["First tweet.","  ","Second tweet."],"threads":"  Threads text  "}`;
  assert.deepEqual(parseChannelDrafts(raw, ["x", "threads"]), {
    x: ["First tweet.", "Second tweet."],
    threads: ["Threads text"],
  });
  assert.deepEqual(parseChannelDrafts(`{"post":"only","x":[]}`, ["x", "threads"]), {});
});

test("paragraphCount splits on blank lines and ignores empty blocks", () => {
  assert.equal(paragraphCount("One line.\nSame paragraph."), 1);
  assert.equal(paragraphCount("First.\n\nSecond.\n \t\nThird."), 3);
  assert.equal(paragraphCount("\n\nOnly one.\n\n\n\n"), 1);
  assert.equal(paragraphCount("   "), 0);
});
