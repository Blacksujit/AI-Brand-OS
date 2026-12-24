// Run: node --import ./test/alias.mjs --test lib/sources/sources.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { contentWords, numberKey, numbersIn, splitSentences } from "./text.ts";
import { hasCasedScript, nameKey, namesIn, namesToConfirm, unsupportedNames } from "./names.ts";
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
  places: new Set(["pune"]),
  thresholds: { linkingDetails: 3, minSupport: 0.4 },
};

test("namesIn skips I, days, months, acronyms, platforms and capitalised sentence starters", () => {
  const text = "Today I posted on LinkedIn. Here the CEO said AI helps. We met Monday in December.";
  assert.deepEqual(namesIn(text, LEX), []);
});

// Live QA 12-14: "Contains a name: Pune, Demo" on a rewrite whose only name-like words were a city and a sentence opener.
const LIVE_REWRITE =
  "We cut a B2B office furniture supplier in Pune down from a 9-step lead form to 3 fields.\n\n" +
  "We also made reps call back within one hour.\n\nDemo bookings went from about 12 a month to 31 in eight weeks.";

test("namesToConfirm leaves a city and a work word out of the publish note", () => {
  assert.deepEqual(namesToConfirm(LIVE_REWRITE, SOURCE_LEXICON), []);
});

test("namesToConfirm still lists a client next to a city", () => {
  assert.deepEqual(namesToConfirm("We moved Brightdesk to Pune.", LEX), ["Brightdesk"]);
});

test("unsupportedNames still catches a city the author never gave", () => {
  const sources = ["We cut the lead form for a furniture supplier in Pune."];
  assert.deepEqual(unsupportedNames("We cut the lead form for a furniture supplier in Mumbai.", sources, SOURCE_LEXICON), ["Mumbai"]);
});

test("namesIn skips a common English word that opens a sentence", () => {
  assert.deepEqual(namesIn("Open rates rose. Checkout completion doubled. Hiring took months.", SOURCE_LEXICON), []);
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
test("a common word opening a sentence is not a claim, so a traced sentence stays sourced", () => {
  const sources: SourceText[] = [{ ref: { kind: "answer", index: 0 }, text: "Email rates rose to 62% after we cut the intro." }];
  const s = only("Open rates rose to 62% after we cut the intro.", sources);
  assert.equal(s.status, "sourced");
  assert.deepEqual(s.unsourced, []);
});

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

// Fixture set (research R6): SC-001..SC-003 measured over every file in ./fixtures.
interface Fixture {
  origin: string;
  post: string;
  answers: { ask: string; answer: string }[];
  facts: { text: string; givenAt: string }[];
  rewrite: string;
  expect: {
    sentences: { status: SentenceAttribution["status"]; sources: SentenceAttribution["sources"] }[];
    unsupported: string[];
    names: string[];
  };
}

const FIXTURE_DIR = new URL("./fixtures/", import.meta.url);
const FIXTURES: [string, Fixture][] = readdirSync(FIXTURE_DIR)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => [file, JSON.parse(readFileSync(new URL(file, FIXTURE_DIR), "utf8")) as Fixture]);

function fixtureSources(fixture: Fixture): SourceText[] {
  return [
    { ref: { kind: "post" }, text: fixture.post },
    ...fixture.answers.map(({ answer }, index): SourceText => ({ ref: { kind: "answer", index }, text: answer })),
    ...fixture.facts.map(({ text }, index): SourceText => ({ ref: { kind: "fact", index }, text })),
  ];
}

const refKey = (ref: SentenceAttribution["sources"][number]): string =>
  ref.kind === "post" ? "post" : `${ref.kind}:${ref.index}`;
const sameRefs = (a: SentenceAttribution["sources"], b: SentenceAttribution["sources"]): boolean =>
  a.length === b.length && a.every((ref) => b.some((other) => refKey(other) === refKey(ref)));

test("fixtures: at least 12, at least 4 captured from real rewrites", () => {
  assert.ok(FIXTURES.length >= 12, `${FIXTURES.length} fixtures`);
  assert.ok(FIXTURES.filter(([, f]) => f.origin.startsWith("captured")).length >= 4);
});

test("fixtures: SC-001 100% flagged, SC-002 0 false red, SC-003 >= 90% correct chips", () => {
  let invented = 0;
  let inventedFlagged = 0;
  let falseRed = 0;
  let sourced = 0;
  let sourcedCorrect = 0;
  let falseFlags = 0;
  let nameMismatches = 0;
  const mismatches: string[] = [];

  for (const [file, fixture] of FIXTURES) {
    const result = attributeSentences(fixture.rewrite, fixtureSources(fixture), SOURCE_LEXICON);
    assertInvariants(result, fixture.rewrite);
    assert.equal(result.length, fixture.expect.sentences.length, `${file}: sentence count`);

    const flagged = result.flatMap((s) => s.unsourced);
    for (const claim of fixture.expect.unsupported) {
      invented++;
      const holders = result.filter((s) => s.text.includes(claim));
      if (flagged.includes(claim) && holders.every((s) => s.status === "unsourced")) inventedFlagged++;
      else mismatches.push(`${file}: invented "${claim}" not flagged red`);
    }
    for (const claim of flagged) {
      if (!fixture.expect.unsupported.includes(claim)) {
        falseFlags++;
        mismatches.push(`${file}: "${claim}" flagged but traced`);
      }
    }

    result.forEach((got, i) => {
      const want = fixture.expect.sentences[i];
      if (!want) return;
      if (want.status !== "unsourced" && got.status === "unsourced") {
        falseRed++;
        mismatches.push(`${file} #${i}: false red "${got.text}"`);
      }
      if (want.status === "sourced") {
        sourced++;
        if (got.status === "sourced" && sameRefs(got.sources, want.sources)) sourcedCorrect++;
        else mismatches.push(`${file} #${i}: want ${want.sources.map(refKey)} got ${got.status} ${got.sources.map(refKey)}`);
      } else if (want.status !== got.status) {
        mismatches.push(`${file} #${i}: want ${want.status} got ${got.status} "${got.text}"`);
      }
    });

    const names = namesIn(fixture.rewrite, SOURCE_LEXICON);
    if (JSON.stringify(names) !== JSON.stringify(fixture.expect.names)) {
      nameMismatches++;
      mismatches.push(`${file}: names want ${JSON.stringify(fixture.expect.names)} got ${JSON.stringify(names)}`);
    }
  }

  const chipRate = sourced === 0 ? 1 : sourcedCorrect / sourced;
  if (mismatches.length > 0) console.log(`fixture mismatches:\n  ${mismatches.join("\n  ")}`);
  console.log(
    `SC-001 ${inventedFlagged}/${invented} flagged; SC-002 ${falseRed} false red; SC-003 ${sourcedCorrect}/${sourced} correct chips`,
  );
  assert.equal(inventedFlagged, invented, "SC-001");
  assert.equal(falseRed, 0, "SC-002");
  assert.equal(falseFlags, 0, "traced numbers and names are never flagged");
  assert.equal(nameMismatches, 0, "names match the hand labels");
  assert.ok(chipRate >= 0.9, `SC-003 ${(chipRate * 100).toFixed(0)}%`);
});

// Speed (research R7, SC-004).
test("attribution of a 3,000-character rewrite takes under 100 ms (SC-004)", () => {
  const filler = (seed: string, length: number): string => {
    const words = ["support", "inbox", "replies", "clinic", "onboarding", "weekend", "pricing", "trial", "hiring", "Priya"];
    let text = "";
    for (let i = 0; text.length < length; i++) text += `${words[i % words.length]} ${seed}${i % 97} ${i % 7 === 6 ? ". " : ""}`;
    return text.slice(0, length);
  };
  const sources: SourceText[] = [
    { ref: { kind: "post" }, text: filler("post", 3000) },
    ...[0, 1, 2].map((index): SourceText => ({ ref: { kind: "answer", index }, text: filler(`a${index}`, 400) })),
    ...Array.from({ length: 12 }, (_, index): SourceText => ({ ref: { kind: "fact", index }, text: filler(`f${index}`, 400) })),
  ];
  const rewrite = filler("rw", 3000);
  for (let i = 0; i < 10; i++) attributeSentences(rewrite, sources, SOURCE_LEXICON);
  // The fastest batch, not one overall mean, against SC-004 itself. The old 10 ms mean failed at random: the same
  // code measured 1-6 ms on an idle laptop and ~20 ms while the parallel runner shares the CPU, so a dev-machine
  // budget that tight measures the machine, not the code. A GC pause no longer counts either.
  const batches = 10;
  const runs = 10;
  let best = Infinity;
  for (let b = 0; b < batches; b++) {
    const start = performance.now();
    for (let i = 0; i < runs; i++) attributeSentences(rewrite, sources, SOURCE_LEXICON);
    best = Math.min(best, (performance.now() - start) / runs);
  }
  assert.ok(best < 100, `fastest batch mean ${best.toFixed(2)} ms`);
});

// Live QA 12-18: "Dr. Kale" split into two sentences, and "Calendar, PC, Dr, Kale, Android, No-shows" were flagged as invented names.
test("splitSentences keeps a title, initial, vs or e.g. with the word after it", () => {
  assert.deepEqual(splitSentences("We met Dr. Kale at the clinic. Mr. Rao and Prof. Iyer joined."), [
    "We met Dr. Kale at the clinic.",
    "Mr. Rao and Prof. Iyer joined.",
  ]);
  assert.deepEqual(splitSentences("Ask A. Rao about it. Compare plans vs. tiers, e.g. the free one. Done."), [
    "Ask A. Rao about it.",
    "Compare plans vs. tiers, e.g. the free one.",
    "Done.",
  ]);
});

test("splitSentences still splits after an ordinary word that ends in a period", () => {
  assert.deepEqual(splitSentences("We shipped Monday. Dr. Kale agreed. Nobody objected."), [
    "We shipped Monday.",
    "Dr. Kale agreed.",
    "Nobody objected.",
  ]);
});

test("namesIn does not flag a title, a two-letter acronym, a product word or a hyphenated opener", () => {
  const text =
    "Dr. Kale's clinic moved its Google Calendar to Android. Every PC got the app. No-shows dropped to 4 a week.";
  assert.deepEqual(namesIn(text, SOURCE_LEXICON), ["Kale"]);
});

test("namesIn still flags an invented client, even after a title", () => {
  assert.deepEqual(namesIn("We onboarded Brightdesk. Dr. Mehta signed.", SOURCE_LEXICON), ["Brightdesk", "Mehta"]);
  assert.deepEqual(unsupportedNames("Dr. Mehta signed.", ["Dr. Kale signed."], SOURCE_LEXICON), ["Mehta"]);
});

test("splitSentences keeps a list number with its point, and still splits after a number that ends a sentence", () => {
  assert.deepEqual(splitSentences("What changed:\n1. Billing moved. It took a week.\n  12. Support trained."), [
    "What changed:",
    "1. Billing moved.",
    "It took a week.",
    "12. Support trained.",
  ]);
  assert.deepEqual(splitSentences("We signed 12. Then we stopped."), ["We signed 12.", "Then we stopped."]);
  assert.deepEqual(splitSentences("40. That is how many left."), ["40.", "That is how many left."]);
});

test("a list number is never a claim, in any of the ways a post writes one", () => {
  const source = [{ ref: { kind: "post" as const }, text: "We moved billing to Stripe and trained support on refunds." }];
  for (const [one, two] of [["1.", "2."], ["1)", "2)"], ["1️⃣", "2️⃣"], ["1.\n", "2.\n"]]) {
    const post = `${one} Moved billing to Stripe.\n${two} Trained support on refunds.`;
    const flagged = attributeSentences(post, source, SOURCE_LEXICON).filter((s) => s.status === "unsourced");
    assert.deepEqual(flagged, [], one);
    assert.deepEqual(numbersIn(post), [], one);
    assert.deepEqual(namesIn(post, SOURCE_LEXICON), ["Stripe"], one);
  }
});

test("an invented number or name inside a numbered point is still flagged", () => {
  const source = [{ ref: { kind: "post" as const }, text: "We moved billing to Stripe." }];
  const [first, second] = attributeSentences("1. Moved billing to Stripe for 40 teams.\n2️⃣ Moved billing for Priya.", source, SOURCE_LEXICON);
  assert.deepEqual([first?.status, first?.unsourced], ["unsourced", ["40"]]);
  assert.deepEqual([second?.status, second?.unsourced], ["unsourced", ["Priya"]]);
  assert.notDeepEqual(numbersIn("We signed 4️⃣0️⃣ teams."), []);
});
