// Run: node --import ./test/alias.mjs --test lib/sources/sources.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { contentWords, numberKey, numbersIn, splitSentences } from "./text.ts";
import { hasCasedScript, nameKey, namesIn, unsupportedNames } from "./names.ts";
import { attributeSentences, type SentenceAttribution, type SourceLexicon, type SourceText } from "./attribute.ts";
import { SOURCE_LEXICON } from "./defaults.ts";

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
});

test("contentWords matches moved/move, shared/share, replies/reply, releases/release", () => {
  const key = (word: string): string => [...contentWords(word, STOP)][0] as string;
  assert.equal(key("moved"), key("move"));
  assert.equal(key("shared"), key("share"));
  assert.equal(key("replies"), key("reply"));
  assert.equal(key("releases"), key("release"));
  assert.equal(key("running"), key("runs"));
  // Stripping would leave fewer than 3 letters, so the word keeps its stem.
  assert.equal(key("uses"), "use");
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

// Attribution (research R3), with the shipped lexicon.
const POST =
  "Our support team was slow. Customers waited days for replies. We changed how we work.";
const ANSWERS = [
  "We moved support to a shared inbox and replies dropped to 4 hours.",
  "Priya ran the switch over two weekends.",
];
const FACTS = [
  "We serve 120 clinics across Pune.",
  "Our churn fell to 2% after onboarding calls.",
  "Priya trained every new clinic owner herself.",
];
const SOURCES: SourceText[] = [
  { ref: { kind: "post" }, text: POST },
  ...ANSWERS.map((text, index): SourceText => ({ ref: { kind: "answer", index }, text })),
  ...FACTS.map((text, index): SourceText => ({ ref: { kind: "fact", index }, text })),
];

function only(rewrite: string, sources: SourceText[] = SOURCES): SentenceAttribution {
  const [first, ...rest] = attributeSentences(rewrite, sources, SOURCE_LEXICON);
  assert.equal(rest.length, 0, "one sentence expected");
  return first as SentenceAttribution;
}

function assertInvariants(result: readonly SentenceAttribution[], rewrite: string): void {
  assert.deepEqual(
    result.map((s) => s.text),
    splitSentences(rewrite),
  );
  for (const s of result) {
    assert.ok(s.sources.length <= 2, `at most two sources: ${s.text}`);
    if (s.status === "linking") assert.deepEqual([s.sources, s.unsourced], [[], []], s.text);
    if (s.status === "sourced") assert.ok(s.sources.length >= 1 && s.unsourced.length === 0, s.text);
    if (s.unsourced.length > 0) assert.equal(s.status, "unsourced", s.text);
  }
}

test("a sentence reusing an answer's details is sourced to that answer", () => {
  const s = only("Replies dropped to 4 hours once we moved support to a shared inbox.");
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.sources, [{ kind: "answer", index: 0 }]);
});

test("a sentence keeping the post's details is sourced to the post", () => {
  const s = only("Customers waited days for replies.");
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.sources, [{ kind: "post" }]);
});

test("a sentence using a saved fact is sourced to that fact's index", () => {
  const s = only("Every new clinic owner was trained by Priya herself.");
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.sources, [{ kind: "fact", index: 2 }]);
});

test("a sentence combining post and answer lists both, answer first, never more than two", () => {
  const s = only("Our slow support team moved everything to a shared inbox.");
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.sources, [{ kind: "answer", index: 0 }, { kind: "post" }]);
  const three = only("Our slow team moved replies to a shared inbox and Priya trained each clinic owner.");
  assert.ok(three.sources.length <= 2);
});

test("a short linking sentence has no sources", () => {
  const s = only("Here's what happened.");
  assert.equal(s.status, "linking");
  assert.deepEqual(s.sources, []);
});

test("equal support from post and answer puts the answer first", () => {
  const sources: SourceText[] = [
    { ref: { kind: "post" }, text: "The launch slipped twice." },
    { ref: { kind: "answer", index: 0 }, text: "The launch slipped twice, honestly." },
  ];
  assert.deepEqual(only("The launch slipped twice.", sources).sources, [{ kind: "answer", index: 0 }]);
});

// Claims (research R3 step 1, US2).
test("a sentence whose details are in no source is unsourced and lists its claims as written", () => {
  const s = only("Brightdesk signed 40 hospitals in Chennai last quarter.");
  assert.equal(s.status, "unsourced");
  assert.deepEqual(s.unsourced, ["Brightdesk", "40", "Chennai"]);
});

test("a reworded sentence with traced claims is not unsourced", () => {
  const s = only("Over two weekends, Priya ran the switch.");
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.unsourced, []);
  assert.deepEqual(s.sources, [{ kind: "answer", index: 1 }]);
});

test("numbers match by key and names by any source, so traced claims stay sourced", () => {
  const rewrite = "We now serve 120 clinics across Pune. Churn fell to 2.0% after onboarding calls.";
  const result = attributeSentences(rewrite, SOURCES, SOURCE_LEXICON);
  assertInvariants(result, rewrite);
  assert.deepEqual(result.map((s) => [s.status, s.unsourced]), [["sourced", []], ["sourced", []]]);
});

test("an invented number in a sentence otherwise from the post is unsourced but keeps the post", () => {
  const s = only("Customers waited 9 days for replies.");
  assert.equal(s.status, "unsourced");
  assert.deepEqual(s.unsourced, ["9"]);
  assert.deepEqual(s.sources, [{ kind: "post" }]);
});

test("an invented name in a sentence otherwise from an answer is unsourced", () => {
  const s = only("Priya and Rahul ran the switch over two weekends.");
  assert.equal(s.status, "unsourced");
  assert.deepEqual(s.unsourced, ["Rahul"]);
  assert.deepEqual(s.sources[0], { kind: "answer", index: 1 });
});

test("a detail only in a voice exemplar is unsourced: exemplars are not sources", () => {
  // The exemplar "We hit 300 signups at Northwind." styles the voice; it is never passed as a source.
  const s = only("We hit 300 signups at Northwind.");
  assert.equal(s.status, "unsourced");
  assert.deepEqual(s.unsourced, ["300", "Northwind"]);
});

test("attribution keeps rewrite order and its invariants hold", () => {
  const rewrite = [
    "Here's what happened.",
    "Customers waited days for replies.",
    "We moved support to a shared inbox and replies dropped to 4 hours.",
    "Priya ran the switch over two weekends.",
    "Every new clinic owner was trained by Priya herself.",
  ].join(" ");
  const result = attributeSentences(rewrite, SOURCES, SOURCE_LEXICON);
  assertInvariants(result, rewrite);
  assert.deepEqual(
    result.map((s) => s.status),
    ["linking", "sourced", "sourced", "sourced", "sourced"],
  );
});
