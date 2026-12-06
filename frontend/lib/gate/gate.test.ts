// Run: node --test lib/gate/gate.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { classifyPost, type GateWords, type Verdict } from "./classify.ts";
import { GATE_RULES } from "./rules.ts";
import { GATE_FUNCTION_WORDS, GATE_INSULTS, GATE_KEY_ROWS, GATE_TARGETS } from "./words.ts";
import { VOICE_STOPWORDS } from "../voice/stopwords.ts";

// Built the same way as lib/gate/defaults.ts (which uses @/ imports node can't resolve).
const WORDS: GateWords = {
  common: new Set([...GATE_FUNCTION_WORDS, ...VOICE_STOPWORDS]),
  insults: new Set(GATE_INSULTS),
  targets: new Set(GATE_TARGETS),
  keyRows: GATE_KEY_ROWS,
};
const classify = (text: string): Verdict => classifyPost(text, GATE_RULES, WORDS);
const label = (verdict: Verdict): string => (verdict.kind === "refused" ? verdict.reason : verdict.kind);

const FIXTURE_DIR = new URL("./fixtures/", import.meta.url);
const EXPECTED = new Set(["post", "not-english", "gibberish", "repetition", "no-words", "bare-link", "code", "abuse"]);

for (const file of readdirSync(FIXTURE_DIR).filter((name) => name.endsWith(".txt")).sort()) {
  test(`fixture ${file}`, () => {
    const raw = readFileSync(new URL(file, FIXTURE_DIR), "utf8").replace(/\r\n/g, "\n");
    const newline = raw.indexOf("\n");
    const header = /^# Expect: (\S+)$/.exec(raw.slice(0, newline));
    assert.ok(header && EXPECTED.has(header[1]), `${file}: first line must be "# Expect: <verdict>"`);
    assert.equal(label(classify(raw.slice(newline + 1))), header[1], file);
  });
}

test("the same text always gets the same verdict", () => {
  const text = "We cut onboarding from 9 days to 2. Here is what changed and why it worked for us.";
  assert.deepEqual(classify(text), classify(text));
});

// One hit and one near miss per rule (research R2). Fixtures pin the probe inputs; these pin the edges.
const SHORT_POST = "Shipped v2 today. 3 months, 2 people, 0 investors. Onwards.";
const HINDI = "आज मैंने अपनी नई कंपनी शुरू की। यह सफर बहुत मुश्किल था लेकिन मैंने हार नहीं मानी। धन्यवाद सभी को।";

test("no-words: symbols and emoji only", () => {
  assert.equal(label(classify("🚀🔥💯 !!! ??? ✨✨✨ --- ***")), "no-words");
});

test("no-words: Hindi counts letters and vowel signs, so it is not no-words", () => {
  assert.notEqual(label(classify(HINDI)), "no-words");
});

test("repetition: one token over and over", () => {
  assert.equal(label(classify("lol lol lol lol lol lol")), "repetition");
});

test("repetition: a repeated word that is under half the tokens is a post", () => {
  assert.equal(label(classify("Yes yes yes, we finally shipped the thing we promised in March.")), "post");
});

test("bare-link: a link with almost no words", () => {
  assert.equal(label(classify("Check this https://example.com/launch")), "bare-link");
});

test("bare-link: a post that ends with a link is a post", () => {
  const text = "We rebuilt our onboarding and wrote down what we learned along the way: https://example.com/blog";
  assert.equal(label(classify(text)), "post");
});

test("code: most lines are code", () => {
  const text = "import fs from 'fs';\nconst data = fs.readFileSync(path);\nif (data) {\n  return data;\n}";
  assert.equal(label(classify(text)), "code");
});

test("code: one line of code inside a post is a post", () => {
  const text = "Today I learned one small trick.\nconst x = cache.get(key) ?? load(key);\nIt saved me an hour of debugging every week.";
  assert.equal(label(classify(text)), "post");
});

test("gibberish: few common words and few pronounceable tokens", () => {
  assert.equal(label(classify("qwrt zxcv bnmk plkj hjkl sdfg")), "gibberish");
});

test("gibberish: keys typed along a row are not words, even with a vowel", () => {
  assert.equal(label(classify("asd qwe asd qwe poi lkj asd qwe")), "gibberish");
  assert.equal(label(classify("asdfasdf qwertyuiop lkjhgfdsa poiuytrewq")), "gibberish");
});

test("gibberish: real words that hold a key run are a post", () => {
  // "erty" in property, liberty and poverty; "tre" in street and trends; "ert" in expert.
  assert.equal(label(classify("Property trends: expert street pricing, poverty, liberty, concerts, alerts.")), "post");
});

test("gibberish: a post about keyboards that types some mash is a post", () => {
  const post = "Every demo I ran last year had asdf asdf in the name field. Then a buyer typed qwerty and the form broke.";
  assert.equal(label(classify(post)), "post");
});

test("gibberish: a short real post with no common words is a post", () => {
  assert.equal(label(classify(SHORT_POST)), "post");
});

test("a 3,000-character paste classifies in under 100 ms (SC-004)", () => {
  const text = "We cut onboarding from 9 days to 2, and here is what changed. ".repeat(48).slice(0, 3000);
  const start = performance.now();
  classify(text);
  assert.ok(performance.now() - start < 100);
});

// Abuse: an insult aimed at the reader or a group, or many insults (research R2). Un-aimed use is a post.
test("abuse: an insult aimed with \"you are all …\"", () => {
  assert.equal(label(classify("Honestly, you are all morons for reading this.")), "abuse");
});

test("abuse: \"you're\" aims an insult too", () => {
  assert.equal(label(classify("If you think hustle is optional, you're a loser.")), "abuse");
});

test("abuse: an earlier insult aimed by \"so are you\"", () => {
  assert.equal(label(classify("Your launch post is trash and so are you.")), "abuse");
});

test("abuse: three insults are abuse even when not aimed", () => {
  assert.equal(label(classify("Idiots, morons and losers everywhere on this feed today.")), "abuse");
});

test("abuse: being called an insult is a post", () => {
  assert.equal(label(classify("I was called an idiot by a client last year and it taught me a lot.")), "post");
});

test("abuse: a negated insult aimed at a group is a post", () => {
  assert.equal(label(classify("People are not idiots. Write like your reader is smart and busy.")), "post");
});

// Script: mostly non-Latin letters means the English-only score can't read it (research R2).
test("not-english: a Hindi post is not-english", () => {
  assert.equal(label(classify(HINDI)), "not-english");
});

test("not-english: a mostly English post with a few Hindi words is a post", () => {
  assert.equal(label(classify("Shipped our first paid plan today. Bahut mushkil tha, lekin done. शुक्रिया to every early user.")), "post");
});

test("abuse: an aimed insult inside a mostly non-Latin post is still abuse", () => {
  const post = "हमने इस साल बहुत मेहनत की और नया प्रोडक्ट लॉन्च किया, टीम ने शानदार काम किया। you are all idiots";
  assert.equal(label(classify(post)), "abuse");
});

test("bare-link: a domain and path without https:// or www.", () => {
  assert.equal(label(classify("example.com/blog/how-we-grew-our-revenue-this-year")), "bare-link");
  assert.equal(label(classify("read this linkedin.com/posts/someone-123456")), "bare-link");
});

test("bare-link: a post that names a domain is a post", () => {
  const post = "We moved our docs to example.com/docs last month and support tickets dropped by a third.";
  assert.equal(label(classify(post)), "post");
});

test("code: bullet points ending in semicolons are a post", () => {
  const post = "What I learned this year:\n- Hire slowly;\n- Fire fast;\n- Ship every week.";
  assert.equal(label(classify(post)), "post");
});
