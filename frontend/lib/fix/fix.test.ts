// Run: node --test lib/fix/fix.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackQuestions, FixParseError, paragraphCount, parseChannelDrafts, parseQuestions, parseRewrite, unsupportedNumbers, type FallbackQuestionCopy } from "./core.ts";
import type { GenericnessReport } from "../voice/genericness.ts";
import { LlmError, type CompletionRequest, type LlmClient } from "../llm/types.ts";
import { isBusy } from "../llm/busy.ts";
import { FixCoach } from "./coach.ts";
import { SOURCE_LEXICON } from "../sources/defaults.ts";
import { splitSentences } from "../sources/text.ts";
import { fixRewriteRequestSchema, type FixAnswer } from "./schema.ts";
import { rewriteScores } from "./scores.ts";
import { SPOKEN_SECTION } from "../prompts/talk.ts";
import { buildFixRewriteUserPrompt, NO_REWRITE_PROBLEMS, rewritePromptVersion } from "../prompts/fix.ts";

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

// Saved facts in the rewrite (spec 001 US2: T013, T015, T016)

const VAULT_POST = "We delivered huge results for a client this quarter. Our team is proud.";
const ANSWERS: FixAnswer[] = [
  { id: "q1", quote: "huge results", ask: "What changed for them?", answer: "Onboarding went from 14 days to 4" },
  { id: "q2", quote: "our team", ask: "Who did it?", answer: "" },
];
const FACT_14 = { text: "Fintech client, support tickets down 30%", question: "What changed for them?" };

test("the rewrite request takes up to 12 saved facts and still parses without them (US2 #3)", () => {
  const base = { post: VAULT_POST, answers: ANSWERS };
  assert.equal(fixRewriteRequestSchema.safeParse(base).success, true);
  const twelve = Array.from({ length: 12 }, (_, i) => ({ text: `Fact ${i}`, question: "What happened?" }));
  assert.equal(fixRewriteRequestSchema.safeParse({ ...base, facts: twelve }).success, true);
  const thirteen = fixRewriteRequestSchema.safeParse({ ...base, facts: [...twelve, FACT_14] });
  assert.equal(thirteen.success, false);
  assert.equal(thirteen.error?.issues[0]?.message, "Too many saved facts in one rewrite.");
});

test("a saved fact over its length limits or empty fails validation", () => {
  const base = { post: VAULT_POST, answers: ANSWERS };
  for (const fact of [
    { text: "x".repeat(401), question: "Q?" },
    { text: "ok", question: "q".repeat(301) },
    { text: "   ", question: "Q?" },
  ]) {
    assert.equal(fixRewriteRequestSchema.safeParse({ ...base, facts: [fact] }).success, false);
  }
});

test("the rewrite prompt without facts is unchanged, byte for byte (US2 #3)", () => {
  const before =
    "## Original post\nWe delivered huge results for a client this quarter. Our team is proud.\n\n## The author's answers\n- About \"huge results\": What changed for them?\n  Answer: Onboarding went from 14 days to 4\n\n## Output\nReturn JSON only:\n{\"post\":\"...\"}\n\nRewrite it now.";
  assert.equal(buildFixRewriteUserPrompt(VAULT_POST, ANSWERS, NO_REWRITE_PROBLEMS, []), before);
  assert.equal(buildFixRewriteUserPrompt(VAULT_POST, ANSWERS, NO_REWRITE_PROBLEMS, [], undefined, []), before);
});

test("saved facts go in their own section after the answers", () => {
  const prompt = buildFixRewriteUserPrompt(VAULT_POST, ANSWERS, NO_REWRITE_PROBLEMS, [], undefined, [FACT_14]);
  const answersAt = prompt.indexOf("## The author's answers");
  const factsAt = prompt.indexOf("## The author's saved facts");
  assert.ok(answersAt >= 0 && factsAt > answersAt && factsAt < prompt.indexOf("## Output"));
  assert.ok(prompt.includes(`Q: ${FACT_14.question}\nA: ${FACT_14.text}`));
});

test("the prompt version names voice and vault when they were used", () => {
  assert.equal(rewritePromptVersion({ voiced: false, withFacts: false }), "fix-2");
  assert.equal(rewritePromptVersion({ voiced: true, withFacts: false }), "fix-2+voice-1");
  assert.equal(rewritePromptVersion({ voiced: false, withFacts: true }), "fix-2+vault-1");
  assert.equal(rewritePromptVersion({ voiced: true, withFacts: true }), "fix-2+voice-1+vault-1");
});

function fakeLlm(reply: string): LlmClient & { calls: CompletionRequest[] } {
  const calls: CompletionRequest[] = [];
  return {
    calls,
    async complete(request) {
      calls.push(request);
      return reply;
    },
  };
}

const DRAFT_WITH_30 = JSON.stringify({
  post: "Onboarding for a fintech client went from 14 days to 4.\n\nSupport tickets fell 30%.\n\nThat was the quarter.",
});

test("a number from a sent fact is not flagged and causes no retry (FR-007, SC-003)", async () => {
  const llm = fakeLlm(DRAFT_WITH_30);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, ANSWERS, { facts: [FACT_14] });
  assert.deepEqual(outcome.unsupported, []);
  assert.equal(llm.calls.length, 1);
  assert.ok(llm.calls[0]?.user.includes("## The author's saved facts"));
});

test("the same number without that fact is flagged", async () => {
  const llm = fakeLlm(DRAFT_WITH_30);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, ANSWERS);
  assert.deepEqual(outcome.unsupported, ["30%"]);
  assert.equal(llm.calls.length, 2);
});

test("the outcome attributes every sentence of the final main post (spec 003 US1)", async () => {
  const llm = fakeLlm(DRAFT_WITH_30);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, ANSWERS, { facts: [FACT_14] });
  assert.deepEqual(
    outcome.sentences.map((s) => s.text),
    splitSentences(outcome.post),
  );
  assert.deepEqual(outcome.sentences[0]?.sources[0], { kind: "answer", index: 0 });
  assert.deepEqual(outcome.sentences[1]?.sources[0], { kind: "fact", index: 0 });
});

// Invented names join the single retry (spec 003 US3: T018)

/** Replies in order (the last repeats); an Error reply makes that call throw. */
function scriptedLlm(replies: readonly (string | Error)[]): LlmClient & { calls: CompletionRequest[] } {
  const calls: CompletionRequest[] = [];
  return {
    calls,
    async complete(request) {
      calls.push(request);
      const reply = replies[Math.min(calls.length, replies.length) - 1];
      if (reply instanceof Error) throw reply;
      return reply ?? "";
    },
  };
}

const NAME_ANSWERS: FixAnswer[] = [
  { id: "q1", quote: "huge results", ask: "What changed for them?", answer: "Ana saw onboarding go from 14 days to 4" },
];
const draftJson = (post: string, extra: Record<string, unknown> = {}): string => JSON.stringify({ post, ...extra });
const CLEAN = "Onboarding went from 14 days to 4.\n\nThe team shipped it in one go.\n\nThat was the quarter.";
const INVENTED = draftJson("Onboarding at Brightdesk went from 14 days to 4.\n\nThe team shipped it in one go.\n\nThat was the quarter.");

test("an invented name triggers the one retry and is named in its note (US3 #1)", async () => {
  const llm = scriptedLlm([INVENTED, draftJson(CLEAN)]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(llm.calls.length, 2);
  assert.ok(!llm.calls[0]?.user.includes("Brightdesk"));
  assert.match(llm.calls[1]?.user ?? "", /named people or companies the author never mentioned: Brightdesk\./);
  assert.deepEqual(outcome.unsupported, []);
});

test("a name that survives the retry is listed after the numbers (US3 #2)", async () => {
  const both = draftJson("Onboarding at Brightdesk went from 14 days to 4.\n\nTickets fell 30%.\n\nThat was the quarter.");
  const llm = scriptedLlm([both, both]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(llm.calls.length, 2);
  assert.deepEqual(outcome.unsupported, ["30%", "Brightdesk"]);
});

test("a name from an answer, also as a possessive, causes no retry (US3 #3)", async () => {
  const llm = scriptedLlm([draftJson("Onboarding went from 14 days to 4.\n\nAna's team shipped it in one go.\n\nAna was happy.")]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(llm.calls.length, 1);
  assert.deepEqual(outcome.unsupported, []);
});

test("an invented name only in the X version is flagged (US3 #5)", async () => {
  const xOnly = draftJson(CLEAN, { x: ["Brightdesk cut onboarding from 14 days to 4."] });
  const llm = scriptedLlm([xOnly, xOnly]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS, { channels: ["x"] });
  assert.equal(llm.calls.length, 2);
  assert.deepEqual(outcome.unsupported, ["Brightdesk"]);
});

test("a failed first draft uses up the retry, even with an invented name (FR-011)", async () => {
  const llm = scriptedLlm([new Error("timeout"), INVENTED]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(llm.calls.length, 2);
  assert.deepEqual(outcome.unsupported, ["Brightdesk"]);
});

// Every name in the delivered post, for the name note (spec 003 US4: T021)

test("names lists every name in the main post, sourced or not, deduped, first appearance first (US4 #1)", async () => {
  const both = draftJson("Ana's team at Brightdesk cut onboarding from 14 days to 4.\n\nAna was happy.\n\nBrightdesk renewed.");
  const llm = scriptedLlm([both]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, [
    { ...(NAME_ANSWERS[0] as FixAnswer), answer: "Ana at Brightdesk saw onboarding go from 14 days to 4" },
  ]);
  assert.deepEqual(outcome.names, ["Ana", "Brightdesk"]);
});

test("names is empty when the post names no one (US4 #2)", async () => {
  const outcome = await new FixCoach(scriptedLlm([draftJson(CLEAN)]), SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.deepEqual(outcome.names, []);
});

test("names is empty for a script without capitals (FR-012)", async () => {
  const hindi = draftJson("हमने ऑनबोर्डिंग 14 दिन से 4 दिन कर दी।\n\nटीम खुश है।\n\nयही तिमाही थी।");
  const outcome = await new FixCoach(scriptedLlm([hindi]), SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.deepEqual(outcome.names, []);
});

test("an empty answer is not a source, and answer indexes stay request indexes", async () => {
  const llm = fakeLlm(DRAFT_WITH_30);
  const answers: FixAnswer[] = [{ ...(ANSWERS[1] as FixAnswer) }, { ...(ANSWERS[0] as FixAnswer), id: "q2" }];
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, answers, { facts: [FACT_14] });
  const refs = outcome.sentences.flatMap((s) => s.sources);
  assert.ok(!refs.some((r) => r.kind === "answer" && r.index === 0));
  assert.deepEqual(outcome.sentences[0]?.sources[0], { kind: "answer", index: 1 });
});

// A busy model

/** Fails with each error in turn, then answers; `waits` records every pause. */
function failingSetup(errors: Error[]): { coach: FixCoach; waits: number[]; calls: () => number } {
  const waits: number[] = [];
  let calls = 0;
  const llm: LlmClient = {
    async complete() {
      const error = errors[calls++];
      if (error) throw error;
      return DRAFT_WITH_30;
    },
  };
  const coach = new FixCoach(llm, SOURCE_LEXICON, async (ms) => void waits.push(ms));
  return { coach, waits, calls: () => calls };
}

test("a busy model is asked again after a wait, longer for 429 than for 503", async () => {
  for (const [status, wait] of [[429, 5_000], [503, 1_500]] as const) {
    const { coach, waits, calls } = failingSetup([new LlmError("busy", status)]);
    const outcome = await coach.rewrite(VAULT_POST, ANSWERS, { facts: [FACT_14] });
    assert.ok(outcome.post.includes("14 days to 4"));
    assert.deepEqual(waits, [wait]);
    assert.equal(calls(), 2);
  }
});

test("other failures are retried without a wait", async () => {
  for (const error of [new LlmError("timeout"), new LlmError("server error", 500), new FixParseError("bad JSON")]) {
    const { coach, waits, calls } = failingSetup([error]);
    await coach.rewrite(VAULT_POST, ANSWERS, { facts: [FACT_14] });
    assert.deepEqual(waits, []);
    assert.equal(calls(), 2);
  }
});

test("a model that stays busy is asked twice, and the error says why", async () => {
  const { coach, waits, calls } = failingSetup([new LlmError("busy", 429), new LlmError("busy", 429)]);
  await assert.rejects(coach.rewrite(VAULT_POST, ANSWERS), (error: unknown) => isBusy(error));
  assert.deepEqual(waits, [5_000]);
  assert.equal(calls(), 2);
});

// Spoken posts (spec 006 ADR-003: T011)

const spokenPrompt = (post: string, spoken?: boolean): string =>
  buildFixRewriteUserPrompt(post, ANSWERS, NO_REWRITE_PROBLEMS, [], undefined, [], spoken);

test("the rewrite request takes `spoken` and still parses without it", () => {
  const base = { post: VAULT_POST, answers: ANSWERS };
  assert.equal(fixRewriteRequestSchema.parse(base).spoken, undefined);
  assert.equal(fixRewriteRequestSchema.parse({ ...base, spoken: true }).spoken, true);
  assert.equal(fixRewriteRequestSchema.safeParse({ ...base, spoken: "yes" }).success, false);
});

test("only a spoken post may come without an answer", () => {
  const unanswered = ANSWERS.map((item) => ({ ...item, answer: " " }));
  for (const answers of [[], unanswered]) {
    assert.equal(fixRewriteRequestSchema.safeParse({ post: VAULT_POST, answers, spoken: true }).success, true);
    for (const spoken of [false, undefined]) {
      const typed = fixRewriteRequestSchema.safeParse({ post: VAULT_POST, answers, spoken });
      assert.equal(typed.error?.issues[0]?.message, "Answer at least one question, even in a few words.");
    }
  }
});

test("without answers the prompt has no empty answers section", () => {
  const prompt = buildFixRewriteUserPrompt(VAULT_POST, [], NO_REWRITE_PROBLEMS, [], undefined, [], true);
  assert.ok(!prompt.includes("## The author's answers"));
  assert.ok(prompt.includes(`${VAULT_POST}\n\n${SPOKEN_SECTION}`));
});

test("a typed post's prompt is the same with spoken off as without it", () => {
  assert.equal(spokenPrompt(VAULT_POST, false), spokenPrompt(VAULT_POST));
  assert.ok(!spokenPrompt(VAULT_POST).includes(SPOKEN_SECTION));
});

test("a spoken post only adds its section, before the output format", () => {
  const prompt = spokenPrompt(VAULT_POST, true);
  assert.equal(prompt.replace(`

${SPOKEN_SECTION}`, ""), spokenPrompt(VAULT_POST));
  assert.ok(prompt.indexOf(SPOKEN_SECTION) < prompt.indexOf("## Output"));
});

test("the coach sends the spoken section on the retry too, and what was said is a source", async () => {
  const llm = scriptedLlm([INVENTED, draftJson(CLEAN)]);
  const outcome = await new FixCoach(llm, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS, { spoken: true });
  assert.equal(llm.calls.length, 2);
  assert.ok(llm.calls.every((call) => call.user.includes(SPOKEN_SECTION)));
  assert.deepEqual(outcome.unsupported, []);
});

test("the prompt version names the spoken section when it was used", () => {
  assert.equal(rewritePromptVersion({ voiced: false, withFacts: false, spoken: true }), "fix-2+spoken-1");
  assert.equal(rewritePromptVersion({ voiced: true, withFacts: true, spoken: true }), "fix-2+voice-1+vault-1+spoken-1");
});

test("a spoken post has no score before, only after; a post the score can't read has neither", () => {
  const rewrite = "Onboarding went from 14 days to 4.";
  const typed = rewriteScores(POST, rewrite, { scorable: true, spoken: false });
  assert.ok(typed.before !== null && typed.before > 0);
  assert.equal(typeof typed.after, "number");
  assert.deepEqual(rewriteScores(POST, rewrite, { scorable: true, spoken: true }), { before: null, after: typed.after });
  assert.deepEqual(rewriteScores(POST, rewrite, { scorable: false, spoken: false }), { before: null, after: null });
});
