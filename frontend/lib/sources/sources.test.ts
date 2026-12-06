// Run: node --import ./test/alias.mjs --test lib/sources/sources.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentWords, numberKey, numbersIn, splitSentences } from "./text.ts";
import { hasCasedScript, nameKey, namesIn, unsupportedNames } from "./names.ts";
import type { SourceLexicon } from "./attribute.ts";

const STOP: ReadonlySet<string> = new Set(["that", "with", "this", "from"]);

test("splitSentences splits after . ! ? and a space", () => {
  assert.deepEqual(splitSentences("We shipped it. Did it work? Yes! Done"), [
    "We shipped it.",
    "Did it work?",
    "Yes!",
    "Done",
  ]);
});

test("splitSentences splits at line breaks and keeps each bullet as one sentence", () => {
  assert.deepEqual(splitSentences("What changed:\n- billing moved\n- support went 24/7\n\nThat's it"), [
    "What changed:",
    "- billing moved",
    "- support went 24/7",
    "That's it",
  ]);
});

test("splitSentences drops empty pieces and does not split inside a number", () => {
  assert.deepEqual(splitSentences("  \n\nRevenue grew 3.5x.   \n \n"), ["Revenue grew 3.5x."]);
  assert.deepEqual(splitSentences(""), []);
});

test("numbersIn ignores list markers and keeps commas, decimals and percent as written", () => {
  assert.deepEqual(numbersIn("1. We hit 1,200 users\n2) and 40% churn at 3.5 stars"), ["1,200", "40%", "3.5"]);
});

test("numberKey drops thousands commas, percent and a zero decimal", () => {
  assert.equal(numberKey("1,200"), "1200");
  assert.equal(numberKey("40%"), "40");
  assert.equal(numberKey("3.0"), "3");
  assert.equal(numberKey("3.5"), "3.5");
});

test("contentWords keeps 4+ letter words that are not stopwords, lowercased", () => {
  assert.deepEqual([...contentWords("The team that won WITH grit", STOP)], ["team", "grit"]);
});

test("contentWords stems so shipped/ship and clients/client match", () => {
  const a = contentWords("We shipped it to clients", STOP);
  const b = contentWords("Ship it to a client", STOP);
  assert.ok(a.has("ship") && b.has("ship"));
  assert.ok(a.has("client") && b.has("client"));
});

test("contentWords drops a possessive: Ana's gives ana", () => {
  assert.ok(contentWords("Ana's call", STOP).has("ana"));
  assert.ok(contentWords("Ana’s call", STOP).has("ana"));
});

test("contentWords keeps naturally doubled endings and short stems intact", () => {
  const words = contentWords("billing called staffed stopping", STOP);
  assert.ok(words.has("bill"));
  assert.ok(words.has("call"));
  assert.ok(words.has("staff"));
  assert.ok(words.has("stop"));
  // Stripping would leave fewer than 4 letters, so the word stays whole.
  assert.ok(contentWords("uses", STOP).has("uses"));
});

test("contentWords keeps inner hyphens and reads scripts with combining marks", () => {
  assert.ok(contentWords("a follow-up note", STOP).has("follow-up"));
  assert.ok(contentWords("हमने ग्राहकों को जोड़ा", STOP).has("ग्राहकों"));
});

// Names (research R4). A small lexicon so the tests don't depend on the shipped lists.
const LEX: SourceLexicon = {
  stopwords: STOP,
  sentenceStart: new Set(["today", "here", "here's", "the", "we", "what", "last"]),
  notNames: new Set(["I", "Monday", "December", "AI", "CEO", "LinkedIn"]),
  thresholds: { linkingDetails: 3, minSupport: 0.4 },
};

test("namesIn skips I, days, months, acronyms, platforms and capitalised sentence starters", () => {
  const text = "Today I posted on LinkedIn. Here the CEO said AI helps. We met Monday in December.";
  assert.deepEqual(namesIn(text, LEX), []);
});

test("namesIn keeps a name at the start of a sentence when it is not a common word", () => {
  assert.deepEqual(namesIn("Brightdesk signed. Today we grew.", LEX), ["Brightdesk"]);
});

test("namesIn treats the first word after a bullet, a colon or a quote as a sentence start", () => {
  assert.deepEqual(namesIn('- Here it is\nWhat helped: Today we shipped. Zed said "Here we go"', LEX), ["Zed"]);
});

test("namesIn joins consecutive capitalised words and drops the possessive", () => {
  assert.deepEqual(namesIn("We hired Ana Lopez's team, then Ana again.", LEX), ["Ana Lopez", "Ana"]);
});

test("namesIn dedupes by key, first appearance first, as written", () => {
  assert.deepEqual(namesIn("We called Ana. Today Ana's boss and Brightdesk. Ana said no.", LEX), ["Ana", "Brightdesk"]);
});

test("nameKey lowercases and strips possessive and punctuation", () => {
  assert.equal(nameKey("Ana's"), "ana");
  assert.equal(nameKey("Ana Lopez,"), "ana lopez");
  assert.equal(nameKey("Brightdesk’s"), "brightdesk");
});

test("unsupportedNames: a possessive or lowercase source spelling still counts", () => {
  assert.deepEqual(unsupportedNames("We called Ana's team.", ["my contact ana at the bank"], LEX), []);
  assert.deepEqual(unsupportedNames("We called Ana.", ["Ana's boss signed"], LEX), []);
});

test("unsupportedNames flags a full name when the source only has the first name", () => {
  assert.deepEqual(unsupportedNames("We hired Ana Lopez.", ["Ana joined us"], LEX), ["Ana Lopez"]);
});

test("unsupportedNames flags a near spelling: Anna against Ana", () => {
  assert.deepEqual(unsupportedNames("We called Anna.", ["Ana joined us"], LEX), ["Anna"]);
});

test("unsupportedNames flags an invented company and keeps first-appearance order", () => {
  assert.deepEqual(unsupportedNames("Brightdesk hired Ana and Zed.", ["Ana joined"], LEX), ["Brightdesk", "Zed"]);
});

test("Hindi text has no cased script and no names", () => {
  const hindi = "हमने इस महीने बारह नए ग्राहक जोड़े।";
  assert.equal(hasCasedScript(hindi), false);
  assert.deepEqual(namesIn(hindi, LEX), []);
  assert.equal(hasCasedScript("Ana joined"), true);
});
