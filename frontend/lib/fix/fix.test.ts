// Run: node --test lib/fix/fix.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackQuestions, FixParseError, paragraphCount, parseChannelDrafts, parseQuestions, parseRewrite, unsupportedNumbers, type FallbackQuestionCopy } from "./core.ts";
import type { GenericnessReport } from "../voice/genericness.ts";
import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "../llm/types.ts";
import { isBusy } from "../llm/busy.ts";
import { GeminiClient } from "../llm/gemini.ts";
import { FixCoach } from "./coach.ts";
import { SOURCE_LEXICON } from "../sources/defaults.ts";
import { splitSentences } from "../sources/text.ts";
import { fixRewriteRequestSchema, type FixAnswer } from "./schema.ts";
import {
  buildFixRewriteUserPrompt,
  FIX_QUESTIONS_SYSTEM_PROMPT,
  FIX_REWRITE_SYSTEM_PROMPT,
  NO_REWRITE_PROBLEMS,
  rewritePromptVersion,
} from "../prompts/fix.ts";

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

test("parseQuestions reads a bare list, which the model sometimes sends", () => {
  const items = [{ quote: "game-changer", ask: "What changed?" }];
  const object = JSON.stringify({ questions: items });
  const expected = parseQuestions(object, POST);
  assert.deepEqual(parseQuestions(JSON.stringify(items), POST), expected);
  assert.deepEqual(parseQuestions(`\`\`\`json\n${JSON.stringify(items)}\n\`\`\``, POST), expected);
  assert.deepEqual(parseQuestions(`Here [as asked]: ${object}`, POST), expected);
  assert.throws(() => parseQuestions("[]", POST), FixParseError);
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
    report([{ label: "Stock phrases", hits: ["thrilled to announce"], points: 8 }]),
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
    report([{ label: "Stock phrases", hits: ["thrilled to announce", "game-changer"], points: 16 }]),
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

test("the questions never ask for a client's name, which the brief tells authors to leave out", () => {
  assert.match(FIX_QUESTIONS_SYSTEM_PROMPT, /Never ask for the name of a client/);
});

test("the rewrite asks for answers built into full sentences", () => {
  assert.match(FIX_REWRITE_SYSTEM_PROMPT, /Every sentence must be correct English on its own/);
});

test("the prompt version names voice and vault when they were used", () => {
  assert.equal(rewritePromptVersion({ voiced: false, withFacts: false }), "fix-4");
  assert.equal(rewritePromptVersion({ voiced: true, withFacts: false }), "fix-4+voice-1");
  assert.equal(rewritePromptVersion({ voiced: false, withFacts: true }), "fix-4+vault-1");
  assert.equal(rewritePromptVersion({ voiced: true, withFacts: true }), "fix-4+voice-1+vault-1");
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

// Questions on a busy model: one more try, because the fallback questions are the same for everyone

const QUESTIONS_JSON = `{"questions":[{"quote":"huge results","ask":"What changed for them?"},{"quote":"Our team","ask":"Who did it?"}]}`;

function questionsSetup(replies: readonly (string | Error)[]): { ask: () => Promise<unknown>; waits: number[]; calls: CompletionRequest[] } {
  const waits: number[] = [];
  const llm = scriptedLlm(replies);
  const coach = new FixCoach(llm, SOURCE_LEXICON, async (ms) => void waits.push(ms));
  return { ask: () => coach.questions(VAULT_POST, report([])), waits, calls: llm.calls };
}

test("questions ask a busy model once more, with the same request", async () => {
  for (const [status, wait] of [[429, 5_000], [503, 1_500]] as const) {
    const { ask, waits, calls } = questionsSetup([new LlmError("busy", status), QUESTIONS_JSON]);
    assert.equal(((await ask()) as unknown[]).length, 2);
    assert.deepEqual(waits, [wait]);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1], calls[0]);
  }
});

test("questions give up after a second busy reply, and don't retry other failures", async () => {
  const busy = questionsSetup([new LlmError("busy", 503)]);
  await assert.rejects(busy.ask(), (error: unknown) => isBusy(error));
  assert.equal(busy.calls.length, 2);
  for (const reply of [new LlmError("timeout"), new LlmError("server error", 500), "not JSON"]) {
    const { ask, waits, calls } = questionsSetup([reply]);
    await assert.rejects(ask());
    assert.deepEqual(waits, []);
    assert.equal(calls.length, 1);
  }
});

// A used-up daily limit: waiting seconds can't help

test("Gemini's 429 for the day is told apart from the one for the minute", async (t) => {
  const refusal = (quotaId: string): string =>
    JSON.stringify({ error: { code: 429, details: [{ violations: [{ quotaId }] }, { retryDelay: "31s" }] } }, null, 2);
  const cases: [string, boolean][] = [
    [refusal("GenerateRequestsPerDayPerProjectPerModel-FreeTier"), true],
    [refusal("GenerateRequestsPerMinutePerProjectPerModel-FreeTier"), false],
    ["<html>not JSON</html>", false],
    ["", false],
  ];
  for (const [body, daily] of cases) {
    t.mock.method(globalThis, "fetch", async () => new Response(body, { status: 429 }));
    const call = new GeminiClient({ apiKey: "k", model: "m", timeoutMs: 1000 }).complete({ system: "s", user: "u", json: true });
    await assert.rejects(call, (error: unknown) => {
      assert.ok(error instanceof LlmError);
      assert.equal(error.status, 429);
      assert.equal(error instanceof DailyLimitError, daily);
      assert.equal(isBusy(error), !daily);
      return true;
    });
  }
});

test("a used-up daily limit is not asked again, for questions or a rewrite", async () => {
  const questions = questionsSetup([new DailyLimitError("used up")]);
  await assert.rejects(questions.ask(), DailyLimitError);
  assert.deepEqual([questions.waits, questions.calls.length], [[], 1]);

  const rewrite = failingSetup([new DailyLimitError("used up")]);
  await assert.rejects(rewrite.coach.rewrite(VAULT_POST, ANSWERS), DailyLimitError);
  assert.deepEqual([rewrite.waits, rewrite.calls()], [[], 1]);
});

test("a two-paragraph rewrite is accepted; one paragraph is sent back once", async () => {
  const two = scriptedLlm([draftJson("Onboarding went from 14 days to 4.\n\nThe team shipped it in one go.")]);
  await new FixCoach(two, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(two.calls.length, 1);
  const one = scriptedLlm([draftJson("Onboarding went from 14 days to 4."), draftJson(CLEAN)]);
  await new FixCoach(one, SOURCE_LEXICON).rewrite(VAULT_POST, NAME_ANSWERS);
  assert.equal(one.calls.length, 2);
  assert.match(one.calls[1]?.user ?? "", /had 1 paragraph\(s\)\. Write at least 2 short paragraphs/);
});
