// Run: node --test lib/roast/markup.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { markablePhrases, markupSegments } from "./markup.ts";

const join = (segs: { text: string }[]): string => segs.map((s) => s.text).join("");
const marked = (segs: { text: string; marked: boolean }[]): string[] =>
  segs.filter((s) => s.marked).map((s) => s.text);

test("marks phrases case-insensitively and preserves the original text", () => {
  const text = "Thrilled to announce our Journey. thrilled to announce again";
  const segs = markupSegments(text, ["thrilled to announce", "journey"]);
  assert.equal(join(segs), text);
  assert.deepEqual(marked(segs), ["Thrilled to announce", "Journey", "thrilled to announce"]);
});

test("uses word boundaries only on word-character edges", () => {
  const segs = markupSegments("We delve. Delved? #AI #AIrocks agree? — done", ["delve", "#AI", "agree?", "—"]);
  assert.deepEqual(marked(segs), ["delve", "#AI", "agree?", "—"]);
});

test("merges overlapping matches into one mark", () => {
  const segs = markupSegments("a game-changer move", ["game-changer", "changer move"]);
  assert.deepEqual(marked(segs), ["game-changer move"]);
  assert.equal(join(segs), "a game-changer move");
});

test("ignores empty phrases, regex characters and phrases absent from the text", () => {
  const segs = markupSegments("price is $5 (ok)", ["", "3×", ".*", "(ok)"]);
  assert.deepEqual(marked(segs), ["(ok)"]);
  assert.deepEqual(markupSegments("", ["x"]), []);
  assert.deepEqual(markupSegments("plain", []), [{ text: "plain", marked: false }]);
});

test("markablePhrases maps the em-dash signal to the dash and drops count-only hits", () => {
  const phrases = markablePhrases([
    { label: "Stock AI phrases", hits: ["delve"], points: 8 },
    { label: "Em dashes", hits: ["3×"], points: 9 },
    { label: "Emoji bullet list", hits: ["4 lines"], points: 6 },
    { label: "Hashtag pile", hits: ["#AI", "#growth"], points: 6 },
  ]);
  assert.deepEqual(phrases, ["delve", "—", "#AI", "#growth"]);
});
