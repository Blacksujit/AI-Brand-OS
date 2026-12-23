// Run: node --import ./test/alias.mjs --test lib/brief/brief.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "../llm/types.ts";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "../studio/quota.ts";
import { QuotaKeys } from "../quota/keys.ts";
import { SOURCE_LEXICON } from "../sources/defaults.ts";
import { BRIEF_QUESTIONS } from "../prompts/brief.ts";
import { VAULT_LIMITS, type Fact } from "../vault/vault.ts";
import { BRIEF_LIMITS, pickBriefQuestions, wordCount, wordsMissing } from "./questions.ts";
import { briefRequestSchema, type BriefRequest } from "./schema.ts";
import { BriefCoach } from "./coach.ts";
import { BriefService } from "./service.ts";
import { BRIEF_MESSAGES } from "./copy.ts";
import { parseBriefDraft, toBriefDraft } from "./draft.ts";

// Picking questions (US3)

const KINDS = ["story", "proof", "lesson"];
const fact = (question: string, givenAt: string): Fact => ({ id: `${question}${givenAt}`, text: "Something", question, givenAt });

test("an empty vault gets the first question of each kind, in order", () => {
  const picked = pickBriefQuestions(BRIEF_QUESTIONS, []);
  assert.deepEqual(picked.map((q) => q.kind), KINDS);
  assert.deepEqual(picked, KINDS.map((kind) => BRIEF_QUESTIONS.find((q) => q.kind === kind)));
});

test("saved answers bring three different questions next time (US3 #1)", () => {
  const first = pickBriefQuestions(BRIEF_QUESTIONS, []);
  const second = pickBriefQuestions(BRIEF_QUESTIONS, first.map((q) => fact(q.ask, "2026-12-07T09:00:00Z")));
  assert.deepEqual(second.map((q) => q.kind), KINDS);
  for (const q of second) assert.ok(!first.some((old) => old.id === q.id), q.id);
});

test("once every question is answered, the one answered longest ago comes back", () => {
  const facts = BRIEF_QUESTIONS.map((q, i) => fact(q.ask, `2026-11-${String(10 + i)}T09:00:00Z`));
  const oldest = BRIEF_QUESTIONS.find((q) => q.kind === "story");
  assert.equal(pickBriefQuestions(BRIEF_QUESTIONS, facts)[0]?.id, oldest?.id);
  // A newer answer to the same question moves it to the back.
  const again = [...facts, fact(oldest?.ask ?? "", "2026-12-01T09:00:00Z")];
  assert.notEqual(pickBriefQuestions(BRIEF_QUESTIONS, again)[0]?.id, oldest?.id);
});

test("the bank has distinct ids and asks, and every ask fits a saved fact", () => {
  assert.equal(new Set(BRIEF_QUESTIONS.map((q) => q.id)).size, BRIEF_QUESTIONS.length);
  assert.equal(new Set(BRIEF_QUESTIONS.map((q) => q.ask)).size, BRIEF_QUESTIONS.length);
  for (const q of BRIEF_QUESTIONS) assert.ok(q.ask.length <= VAULT_LIMITS.questionMax);
});

test("words are counted across answers, also without spaces between them", () => {
  assert.equal(wordCount("We cut it from 14 days to 4."), 8);
  assert.equal(wordCount("  … 👍 "), 0);
  assert.ok(wordCount("我们把客户入职时间从十四天缩短到了四天") >= 8);
  assert.equal(wordsMissing(["one two three", "", "four"]), BRIEF_LIMITS.minWords - 4);
  assert.equal(wordsMissing([Array(40).fill("word").join(" ")]), 0);
});

// The request

const [STORY, PROOF, LESSON] = pickBriefQuestions(BRIEF_QUESTIONS, []).map((q) => q.id) as [string, string, string];
const ANSWERS: BriefRequest["answers"] = [
  { id: STORY, answer: "Ana's clinic lost new patients because onboarding took two weeks of paper forms" },
  { id: PROOF, answer: "Onboarding went from 14 days to 4" },
  { id: LESSON, answer: "Sit at the front desk for a morning before you design anything" },
];

test("the schema takes known, distinct question ids only (ADR-005)", () => {
  const ok = (answers: unknown): boolean => briefRequestSchema.safeParse({ answers }).success;
  assert.ok(ok(ANSWERS));
  assert.ok(!ok([]));
  assert.ok(!ok([{ id: "story-99", answer: "x" }]));
  assert.ok(!ok([ANSWERS[0], ANSWERS[0]]));
  assert.ok(!ok([{ id: STORY, answer: "x".repeat(401) }]));
});

// Writing (US1)

/** Replies in order (the last repeats); an Error reply makes that call throw. */
function scriptedLlm(...replies: (string | Error)[]): LlmClient & { calls: CompletionRequest[] } {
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

const GOOD = JSON.stringify({
  post: "Ana's clinic was losing new patients to paper forms.\n\nOnboarding went from 14 days to 4.\n\nSit at the front desk for a morning before you design anything.",
  x: ["Onboarding went from 14 days to 4."],
  threads: "Onboarding went from 14 days to 4.",
});
const INVENTED = JSON.stringify({
  post: "Ana's clinic was losing patients.\n\nBrightdesk saw bookings rise 30%.\n\nSit at the front desk for a morning.",
});

test("the prompt carries each question with its answer and skips blank ones", async () => {
  const llm = scriptedLlm(GOOD);
  await new BriefCoach(llm, SOURCE_LEXICON).write([ANSWERS[0]!, { id: PROOF, answer: "" }, ANSWERS[2]!]);
  const asked = (id: string): string => BRIEF_QUESTIONS.find((q) => q.id === id)?.ask ?? "";
  const user = llm.calls[0]?.user ?? "";
  assert.ok(user.includes(`Q: ${asked(STORY)}\nA: ${ANSWERS[0]!.answer}`));
  assert.ok(!user.includes(asked(PROOF)));
  assert.ok(!user.includes("original post"));
});

test("every sentence traces to an answer or a fact, never to a post", async () => {
  const outcome = await new BriefCoach(scriptedLlm(GOOD), SOURCE_LEXICON).write(ANSWERS);
  assert.deepEqual(outcome.unsupported, []);
  assert.deepEqual(outcome.sentences.map((s) => s.sources[0]), [0, 1, 2].map((index) => ({ kind: "answer", index })));
});

test("an invented name and number get one retry, then are flagged (SC-001)", async () => {
  const llm = scriptedLlm(INVENTED);
  const outcome = await new BriefCoach(llm, SOURCE_LEXICON).write(ANSWERS);
  assert.equal(llm.calls.length, 2);
  assert.match(llm.calls[1]?.user ?? "", /Brightdesk/);
  assert.deepEqual(outcome.unsupported, ["30%", "Brightdesk"]);
  assert.equal(outcome.sentences.find((s) => s.text.includes("Brightdesk"))?.status, "unsourced");
});

const withCause = (cause: string): string =>
  JSON.stringify({ post: `Ana's clinic was losing new patients${cause}

Onboarding went from 14 days to 4.

Sit at the front desk for a morning.` });

test("an added cause or moment gets the one retry, naming the words (FR-010)", async () => {
  const llm = scriptedLlm(withCause(" right when I arrived, and most people blame ads."), withCause("."));
  const answers = [{ id: STORY, answer: "Ana's clinic was losing new patients" }, ANSWERS[1]!, ANSWERS[2]!];
  const outcome = await new BriefCoach(llm, SOURCE_LEXICON).write(answers);
  assert.equal(llm.calls.length, 2);
  assert.match(llm.calls[1]?.user ?? "", /"right when", "most people"/);
  assert.ok(!outcome.post.includes("right when"));
});

test("the same words cause no retry when the author used them, and are never listed as invented", async () => {
  const llm = scriptedLlm(withCause(" because of paper forms."));
  await new BriefCoach(llm, SOURCE_LEXICON).write(ANSWERS);
  assert.equal(llm.calls.length, 1);
  const kept = scriptedLlm(withCause(" because of paper forms."));
  const outcome = await new BriefCoach(kept, SOURCE_LEXICON).write([{ id: STORY, answer: "Ana's clinic was losing new patients to paper forms" }, ANSWERS[1]!, ANSWERS[2]!]);
  assert.equal(kept.calls.length, 2);
  assert.deepEqual(outcome.unsupported, []);
});

test("a retry over wording alone never costs a good draft: a failed or worse one is dropped", async () => {
  const answers = [{ id: STORY, answer: "Ana's clinic was losing new patients to paper forms" }, ANSWERS[1]!, ANSWERS[2]!];
  for (const second of [new Error("timeout"), INVENTED]) {
    const llm = scriptedLlm(withCause(" because of paper forms."), second);
    const outcome = await new BriefCoach(llm, SOURCE_LEXICON).write(answers);
    assert.equal(llm.calls.length, 2);
    assert.match(outcome.post, /because of paper forms/);
    assert.deepEqual(outcome.unsupported, []);
  }
});

// Deciding (US2, SC-002)

const CODE = "TEST-CODE";
const NOW = new Date("2026-12-07T09:00:00Z");
const IP = "10.0.0.1";

function setup(llm: LlmClient | null, limit = 5) {
  const waits: number[] = [];
  const quota = new QuotaGuard(
    new MemoryQuotaStore(),
    { freeDailyLimit: 3, accessCodes: parseAccessCodes(`${CODE}:${limit}:2026-12-31,OLD-CODE:5:2026-01-01`) },
    new QuotaKeys({ namespace: "test", scope: "fix", secret: "secret" }),
  );
  const service = new BriefService({ quota, llm, lexicon: SOURCE_LEXICON, wait: async (ms) => void waits.push(ms) });
  return {
    waits,
    run: (over: Partial<BriefRequest> = {}) => service.run({ answers: ANSWERS, accessCode: CODE, ...over }, IP, NOW),
    remaining: async () => {
      const probe = await quota.reserve(IP, CODE, NOW);
      await probe.release();
      return probe.allowed ? probe.remaining + 1 : 0;
    },
  };
}

test("no code, an unknown code and an expired code are refused before any model call", async () => {
  const llm = scriptedLlm(GOOD);
  const { run, remaining } = setup(llm);
  for (const [accessCode, message] of [
    [undefined, BRIEF_MESSAGES.needsPro],
    ["", BRIEF_MESSAGES.needsPro],
    ["NOPE", BRIEF_MESSAGES.unknownCode],
    ["OLD-CODE", BRIEF_MESSAGES.expiredCode],
  ] as const) {
    assert.deepEqual(await run({ accessCode }), { status: 402, body: { error: "pro", message } });
  }
  assert.equal(llm.calls.length, 0);
  assert.equal(await remaining(), 5);
});

test("thin, junk and abusive answers are refused before any model call", async () => {
  const llm = scriptedLlm(GOOD);
  const { run, remaining } = setup(llm);
  const answered = (answer: string) => run({ answers: [{ id: STORY, answer }] });
  assert.deepEqual(await answered("Signed a client"), { status: 422, body: { error: "answers", message: BRIEF_MESSAGES.thin } });
  const mash = await answered("asdf qwer zxcv hjkl ".repeat(7));
  assert.deepEqual(mash, { status: 422, body: { error: "answers", message: BRIEF_MESSAGES.junk } });
  const abuse = await answered("You are all idiots and everyone in this office is an idiot who should never have been hired at all, not even for one day");
  assert.deepEqual(abuse, { status: 422, body: { error: "answers", message: BRIEF_MESSAGES.abuse } });
  assert.equal(llm.calls.length, 0);
  assert.equal(await remaining(), 5);
});

test("a post costs one fix and comes back in the rewrite's shape", async () => {
  const { run, remaining } = setup(scriptedLlm(GOOD));
  const { status, body } = await run();
  assert.equal(status, 200);
  assert.ok(!("error" in body));
  assert.equal(body.before, null);
  assert.equal(typeof body.after, "number");
  assert.equal(body.remaining, 4);
  assert.deepEqual(body.versions.map((v) => v.channel), ["x", "threads"]);
  assert.deepEqual(body.locked, []);
  assert.match(body.promptVersion, /^brief-\d+$/);
  assert.equal(await remaining(), 4);
});

test("a used-up code makes no model call", async () => {
  const llm = scriptedLlm(GOOD);
  const { run } = setup(llm, 1);
  assert.equal((await run()).status, 200);
  assert.deepEqual(await run(), { status: 402, body: { error: "quota", message: BRIEF_MESSAGES.usedUp } });
  assert.equal(llm.calls.length, 1);
});

test("a model that fails twice, or is missing, charges nothing", async () => {
  const llm = scriptedLlm(new Error("timeout"));
  const failing = setup(llm);
  assert.deepEqual(await failing.run(), { status: 503, body: { error: "unavailable", message: BRIEF_MESSAGES.failed } });
  assert.equal(llm.calls.length, 2);
  assert.equal(await failing.remaining(), 5);
  const missing = setup(null);
  assert.equal((await missing.run()).status, 503);
  assert.equal(await missing.remaining(), 5);
});

test("a busy model gets one wait, then says so and charges nothing", async () => {
  const once = setup(scriptedLlm(new LlmError("busy", 429), GOOD));
  assert.equal((await once.run()).status, 200);
  assert.deepEqual(once.waits, [5_000]);
  const llm = scriptedLlm(new LlmError("busy", 503));
  const always = setup(llm);
  assert.deepEqual(await always.run(), { status: 503, body: { error: "unavailable", message: BRIEF_MESSAGES.busy } });
  assert.deepEqual(always.waits, [1_500]);
  assert.equal(llm.calls.length, 2);
  assert.equal(await always.remaining(), 5);
});

test("a used-up daily limit is said at once and charges nothing", async () => {
  const llm = scriptedLlm(new DailyLimitError("used up"));
  const run = setup(llm);
  assert.deepEqual(await run.run(), { status: 503, body: { error: "unavailable", message: BRIEF_MESSAGES.dailyLimit } });
  assert.deepEqual([run.waits, llm.calls.length], [[], 1]);
  assert.equal(await run.remaining(), 5);
});

test("saved facts are sources and voice examples are not", async () => {
  const exemplar = "Brightdesk saw bookings rise 30% after we changed one form at the front desk.";
  const voice = {
    exemplars: [exemplar],
    stats: { avgSentenceWords: 9, sentenceCv: 0.5, shortLineRatio: 0.5, openers: [], signatureWords: [], avoidWords: [], usesEmDash: false },
  };
  const voiced = await setup(scriptedLlm(INVENTED)).run({ voice });
  assert.ok(!("error" in voiced.body) && voiced.body.voiced);
  assert.ok(!("error" in voiced.body) && voiced.body.unsupported.includes("Brightdesk"));
  const backed = await setup(scriptedLlm(INVENTED)).run({ facts: [{ text: exemplar, question: "What changed?" }] });
  assert.ok(!("error" in backed.body));
  assert.deepEqual(backed.body.unsupported, []);
  assert.match(backed.body.promptVersion, /\+vault-1$/);
});

test("answers the score can't read get a post and no score", async () => {
  const hindi = "हमने क्लिनिक की ऑनबोर्डिंग को चौदह दिन से चार दिन कर दिया और अब मरीज़ों को कागज़ के फ़ॉर्म नहीं भरने पड़ते हैं, बस एक पन्ना काफ़ी है";
  const { status, body } = await setup(scriptedLlm(GOOD)).run({ answers: [{ id: STORY, answer: hindi }] });
  assert.equal(status, 200);
  assert.ok(!("error" in body) && body.after === null);
});

// Unsent answers kept for this tab

test("a draft comes back with the same questions, even after rotation would pick others", () => {
  const first = pickBriefQuestions(BRIEF_QUESTIONS, []);
  const rotated = pickBriefQuestions(BRIEF_QUESTIONS, first.map((q) => fact(q.ask, "2026-12-07T09:00:00Z")));
  const draft = toBriefDraft(rotated, { [rotated[1]!.id]: "11 a week to 19" });
  assert.deepEqual(parseBriefDraft(JSON.parse(JSON.stringify(draft)), BRIEF_QUESTIONS), {
    questionIds: rotated.map((q) => q.id),
    answers: { [rotated[1]!.id]: "11 a week to 19" },
  });
});

test("blank answers are not a draft", () => {
  const questions = pickBriefQuestions(BRIEF_QUESTIONS, []);
  assert.equal(toBriefDraft(questions, {}), null);
  assert.equal(toBriefDraft(questions, { [questions[0]!.id]: "  \n" }), null);
});

test("a damaged draft, or one whose questions left the bank, is dropped", () => {
  const ids = pickBriefQuestions(BRIEF_QUESTIONS, []).map((q) => q.id);
  const answers = { [ids[0]!]: "Signed a client" };
  for (const raw of [null, "x", 3, [], {}, { questionIds: ids }, { questionIds: ids, answers: null }, { questionIds: "abc", answers }]) {
    assert.equal(parseBriefDraft(raw, BRIEF_QUESTIONS), null, JSON.stringify(raw));
  }
  assert.equal(parseBriefDraft({ questionIds: ["gone", ids[1], ids[2]], answers }, BRIEF_QUESTIONS), null);
  assert.equal(parseBriefDraft({ questionIds: [...ids, ids[0]], answers }, BRIEF_QUESTIONS), null);
  assert.equal(parseBriefDraft({ questionIds: ids, answers: { [ids[0]!]: 5 } }, BRIEF_QUESTIONS), null);
});

test("brief messages count in posts, the same unit the pricing page sells", () => {
  for (const [name, message] of Object.entries(BRIEF_MESSAGES)) assert.doesNotMatch(message, /\b(fix|fixes|rewrites?)\b/i, name);
});
