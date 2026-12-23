// Run: node --import ./test/alias.mjs --test lib/sources/postLines.test.ts
// The lines on the finished post and the cards their threads reach (spec 038, canvas row 15).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SentenceAttribution, SourceRef } from "@/lib/sources/attribute";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";
import { cutLine, openSources } from "./openLines.ts";
import { postLines, sourceCards, type GivenWords } from "./postLines.ts";

const POST: SourceRef = { kind: "post" };
const A0: SourceRef = { kind: "answer", index: 0 };
const A1: SourceRef = { kind: "answer", index: 1 };
const F0: SourceRef = { kind: "fact", index: 0 };
const traced = (text: string, ...sources: SourceRef[]): SentenceAttribution => ({ text, status: "sourced", sources, unsourced: [] });
const untraced = (text: string, ...unsourced: string[]): SentenceAttribution => ({ text, status: "unsourced", sources: [POST], unsourced });

const CLOSED = "We closed the books in 4 days this month.";
const USED = "It used to take 9.";
const FIX = "The fix was boring: one shared checklist.";
const PRIYA = "Priya wrote the first version on a Friday.";
const SAVED = "It saved us 40 hours.";
const LOVED = "Every client loved it.";
const SENTENCES = [traced(CLOSED, POST), traced(USED, POST), traced(FIX, A0), traced(PRIYA, A1), untraced(LOVED), untraced(SAVED, "40")];
const TEXT = `${CLOSED} ${USED}\n\n${FIX}\n\n${PRIYA}\n\n${LOVED} ${SAVED}`;
const RESULT = { unsupported: ["40"], sentences: SENTENCES };
const GIVEN: GivenWords = {
  draft: "I'm thrilled to share that our team closed the books in 4 days this month. It used to take 9. A real game changer.",
  answers: [
    { ask: "What made it 4 days?", answer: " One shared checklist. Boring. " },
    { ask: "Who did it?", answer: "Priya wrote it on a Friday." },
  ],
  facts: [{ text: "First hire in Pune.", question: "Where did you hire?" }],
};

test("neighbours from the same source are one line; lines with no source stay apart, flagged", () => {
  assert.deepEqual(postLines(TEXT, RESULT), [
    { text: `${CLOSED} ${USED}`, sources: [POST], flagged: false, items: [] },
    { text: FIX, sources: [A0], flagged: false, items: [] },
    { text: PRIYA, sources: [A1], flagged: false, items: [] },
    { text: LOVED, sources: [], flagged: true, items: [] },
    { text: SAVED, sources: [], flagged: true, items: ["40"] },
  ]);
});

test("a line break keeps two lines apart even from the same source", () => {
  for (const gap of ["\n", "\n\n", "\n \n"]) assert.equal(postLines(`${CLOSED}${gap}${USED}`, RESULT).length, 2);
});

test("linking lines and lines the author wrote have no source and no flag", () => {
  const linking: SentenceAttribution = { text: "That was it.", status: "linking", sources: [], unsourced: [] };
  const lines = postLines("That was it. I typed this myself.", { unsupported: [], sentences: [linking] });
  assert.deepEqual(lines.map(({ sources, flagged }) => ({ sources, flagged })), [
    { sources: [], flagged: false },
    { sources: [], flagged: false },
  ]);
});

test("a flagged line exists exactly when Post is held, through every edit", () => {
  const texts = [
    TEXT,
    cutLine(TEXT, LOVED),
    cutLine(cutLine(TEXT, LOVED), SAVED),
    `${CLOSED} We now save 40 hours a week.`, // reworded, but the number nobody gave is still there
    `${CLOSED} Two clients asked to keep it.`,
    `1. ${CLOSED}\n2. ${SAVED}`,
    `40. ${SAVED}`,
    `  ${LOVED}  `,
    "",
    "\n\n",
  ];
  for (const text of texts) {
    const open = openSources(text, RESULT);
    const held = open.items.length + open.lines.length > 0;
    assert.equal(postLines(text, RESULT).some((line) => line.flagged), held, JSON.stringify(text));
  }
});

test("cutting every flagged line lets the post go", () => {
  let text = TEXT;
  for (const line of postLines(text, RESULT).filter((l) => l.flagged)) text = cutLine(text, line.text);
  assert.equal(text, `${CLOSED} ${USED}\n\n${FIX}\n\n${PRIYA}`);
  assert.equal(postLines(text, RESULT).some((line) => line.flagged), false);
});

test("each card holds the person's own words, in the order the post uses them", () => {
  assert.deepEqual(sourceCards(postLines(TEXT, RESULT), GIVEN, VOICE_STOPWORDS), [
    { key: "post:0+1", kind: "post", said: "I'm thrilled to share that our team closed the books in 4 days this month. It used to take 9.", asked: null, lines: [0] },
    { key: "answer:0", kind: "answer", said: "One shared checklist. Boring.", asked: "What made it 4 days?", lines: [1] },
    { key: "answer:1", kind: "answer", said: "Priya wrote it on a Friday.", asked: "Who did it?", lines: [2] },
  ]);
});

test("lines share a card, one line can reach two, and the draft gives a card per passage", () => {
  const text = `${FIX}\n\n${CLOSED}\n\n${PRIYA}\n\n${USED}`;
  const sentences = [traced(FIX, A0), traced(CLOSED, POST, F0), traced(PRIYA, A0), traced(USED, POST)];
  const cards = sourceCards(postLines(text, { unsupported: [], sentences }), GIVEN, VOICE_STOPWORDS);
  assert.deepEqual(cards.map(({ key, lines }) => [key, lines]), [
    ["answer:0", [0, 2]],
    ["post:0", [1]],
    ["fact:0", [1]],
    ["post:1", [3]],
  ]);
});

test("without the words this tab no longer has, the card says so instead of guessing", () => {
  const lines = postLines(TEXT, RESULT);
  const cards = sourceCards(lines, { draft: "", answers: [], facts: [] }, VOICE_STOPWORDS);
  assert.deepEqual(cards.map((card) => card.said), [null, null, null]);
});

test("the draft card shows where every number and word came from, not only the closest sentence", () => {
  const draft = "The audit took 9 days. Our finance team dreads every month end close. Lunch was good.";
  const line = "Our finance team used to spend 9 days on the month end close.";
  const [card] = sourceCards(postLines(line, { unsupported: [], sentences: [traced(line, POST)] }), { draft, answers: [], facts: [] }, VOICE_STOPWORDS);
  assert.equal(card.said, "The audit took 9 days. Our finance team dreads every month end close.");
});
