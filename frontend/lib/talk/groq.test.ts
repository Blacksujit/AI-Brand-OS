// Run: node --import ./test/alias.mjs --test lib/talk/groq.test.ts
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { GroqClient, type SpeechSegment, type SpeechText } from "../llm/groq.ts";
import { LlmError } from "../llm/types.ts";
import { GROQ_TALK_PROMPT_VERSION } from "../prompts/talk.ts";
import { createTranscriberFromEnv } from "./fromEnv.ts";
import { GroqTranscriber } from "./groqTranscriber.ts";
import { TALK_LIMITS } from "./schema.ts";
import { hasSpeech } from "./silence.ts";

const AUDIO = { mimeType: "audio/mp4", bytes: new Uint8Array([1, 2, 3]) } as const;
const SAID = "I cut Meera's invoicing from 14 days to 4.";
const CLEAR: SpeechSegment = { noSpeech: 0.01, logprob: -0.2 };
const UNSURE: SpeechSegment = { noSpeech: 0.4, logprob: -0.5 };
const spoken = (text: string, language = "English", ...segments: SpeechSegment[]): SpeechText => ({
  text,
  language,
  segments: segments.length ? segments : [CLEAR],
});

interface Call {
  url: string;
  init: RequestInit;
}

/** Answers fetch in order. An Error is thrown; asking for more than it has is a test failure. */
function fakeFetch(t: TestContext, ...replies: (Response | Error)[]): Call[] {
  const calls: Call[] = [];
  t.mock.method(globalThis, "fetch", async (url: unknown, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const reply = replies[calls.length - 1];
    if (!reply) throw new Error("called too often");
    if (reply instanceof Error) throw reply;
    return reply;
  });
  return calls;
}

const whisper = (text: string, language = "English", noSpeech = 0.01, logprob = -0.2): Response =>
  Response.json({ text: ` ${text}`, language, segments: [{ no_speech_prob: noSpeech, avg_logprob: logprob }] });
const chat = (content: string): Response => Response.json({ choices: [{ message: { content } }] });
const english = (text: string): Response => chat(JSON.stringify({ english: text }));
const gemini = (text: string): Response =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ heard: true, english: text }) }] } }] });
const groq = (): GroqTranscriber => new GroqTranscriber(new GroqClient({ apiKey: "k" }));
const form = (call: Call | undefined): FormData => call?.init.body as FormData;

// Silence: values and texts are from real Whisper answers (T021)

test("what Whisper invents for silence and noise is not speech", () => {
  for (const [name, speech] of Object.entries({
    "only a full stop, however sure": spoken(".", "English", { noSpeech: 0.03, logprob: -0.09 }),
    empty: spoken(""),
    "a minute of silence": spoken("you you", "English", { noSpeech: 0.701, logprob: -0.71 }, { noSpeech: 0.701, logprob: -0.71 }),
    noise: spoken("Thank you for watching!", "Norwegian Nynorsk", { noSpeech: 0.112, logprob: -0.54 }),
    "a subtitle credit": spoken("Undertexter från Amara.org-gemenskapen", "Norwegian Nynorsk", { noSpeech: 0.112, logprob: -0.19 }),
    "another language": spoken("Obrigado.", "Portuguese", { noSpeech: 0.147, logprob: -0.2 }),
    "a fan": spoken("so", "English", { noSpeech: 0.247, logprob: -0.47 }),
    "a guess": spoken("The The", "Norwegian Nynorsk", { noSpeech: 0.9, logprob: -2.21 }, { noSpeech: 0.033, logprob: -2.28 }),
  })) {
    assert.equal(hasSpeech(speech), false, name);
  }
});

test("short real answers are speech, also when Whisper is unsure", () => {
  for (const speech of [
    spoken("14."),
    spoken("Thank you."),
    spoken("you", "English", { noSpeech: 0.035, logprob: -0.8 }),
    spoken("510 million by", "English", { noSpeech: 0.614, logprob: -0.62 }),
    spoken("Camp David Accords 1978.", "English", { noSpeech: 0.105, logprob: -0.45 }),
    spoken("जोड़ती हुए", "Hindi", { noSpeech: 0.616, logprob: -0.27 }),
    spoken("آپ کا سواقت ہے", "Urdu", { noSpeech: 0.432, logprob: -0.3 }),
    spoken("I said thank you to the whole team", "English", UNSURE),
    { text: "14 days", language: "English", segments: [] },
  ]) {
    assert.equal(hasSpeech(speech), true, speech.text);
  }
});

// Groq

test("the recording is written down by Whisper, then put into English", async (t) => {
  const calls = fakeFetch(t, whisper("um, I cut it", "English"), english(` ${SAID} `));
  assert.deepEqual(await groq().transcribe(AUDIO), { text: SAID, promptVersion: GROQ_TALK_PROMPT_VERSION });

  const file = form(calls[0]).get("file") as File;
  assert.match(calls[0]?.url ?? "", /\/audio\/transcriptions$/);
  assert.equal(file.name, "recording.mp4");
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), AUDIO.bytes);
  assert.equal(form(calls[0]).get("model"), "whisper-large-v3");
  assert.equal(form(calls[0]).get("language"), null);

  const body = JSON.parse(String(calls[1]?.init.body));
  assert.match(calls[1]?.url ?? "", /\/chat\/completions$/);
  assert.equal(body.model, "openai/gpt-oss-120b");
  assert.deepEqual(body.messages[1], { role: "user", content: "um, I cut it" });
});

test("Hindi is not asked for twice; a language we don't expect is asked again as Hindi, once", async (t) => {
  const hindi = fakeFetch(t, whisper("चौदह दिन", "Hindi"), english("14 days"));
  assert.equal((await groq().transcribe(AUDIO))?.text, "14 days");
  assert.equal(hindi.length, 2);

  const urdu = fakeFetch(t, whisper("اکتالیس گیندوں", "Urdu"), whisper("41 गेंदों", "Hindi"), english("41 balls"));
  assert.equal((await groq().transcribe(AUDIO))?.text, "41 balls");
  assert.equal(form(urdu[1]).get("language"), "hi");
  assert.equal(JSON.parse(String(urdu[2]?.init.body)).messages[1].content, "41 गेंदों");
});

test("silence is null after one call", async (t) => {
  const calls = fakeFetch(t, whisper("Thank you for watching!", "Norwegian Nynorsk", 0.112, -0.54));
  assert.equal(await groq().transcribe(AUDIO), null);
  assert.equal(calls.length, 1);
});

test("nothing but fillers is null, and long text is cut between words", async (t) => {
  fakeFetch(t, whisper("um, uh"), english(" "), whisper("seven77"), english("seven77 ".repeat(1000)));
  assert.equal(await groq().transcribe(AUDIO), null);
  const text = (await groq().transcribe(AUDIO))?.text ?? "";
  assert.ok(text.length <= TALK_LIMITS.textMax && text.endsWith(" seven77"));
});

test("a Groq failure is an LlmError without the transcript", async (t) => {
  const leaky = { error: { message: "bad json", failed_generation: SAID } };
  for (const replies of [
    [Response.json(leaky, { status: 500 })],
    [whisper(SAID), Response.json(leaky, { status: 400 })],
    [new Response(`${SAID} not json`)],
    [Response.json({ text: 1 })],
    [whisper(SAID), new Response(SAID)],
    [whisper(SAID), chat("")],
    [whisper(SAID), chat(SAID)],
    [whisper(SAID), chat(JSON.stringify({ said: SAID }))],
    [new TypeError("fetch failed")],
  ]) {
    fakeFetch(t, ...replies);
    await assert.rejects(groq().transcribe(AUDIO), (error: Error) => !error.message.includes("Meera") && !/called too often/.test(error.message));
  }
});

test("all Groq calls share one time limit", async (t) => {
  const calls = fakeFetch(t, whisper("x", "Urdu"), whisper("x", "Hindi"), english("x"));
  await groq().transcribe(AUDIO);
  assert.ok(calls[0]?.init.signal);
  assert.equal(new Set(calls.map((call) => call.init.signal)).size, 1);

  // Never answers; only the signal ends it. A referenced timer keeps the process alive meanwhile.
  const alive = setTimeout(() => {}, 5_000);
  t.after(() => clearTimeout(alive));
  t.mock.method(globalThis, "fetch", (_url: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))),
  );
  await assert.rejects(new GroqTranscriber(new GroqClient({ apiKey: "k" }), 20).transcribe(AUDIO), (error: unknown) => error instanceof LlmError && error.timedOut);
});

test("the limits of both providers fit in the route's 30 seconds", () => {
  assert.ok(TALK_LIMITS.groqMs + TALK_LIMITS.geminiMs <= 28_000);
});

// Order: the providers behind POST /api/transcribe

function env(t: TestContext, values: Record<string, string | undefined>): void {
  for (const [name, value] of Object.entries(values)) {
    const before = process.env[name];
    t.after(() => void (before === undefined ? delete process.env[name] : (process.env[name] = before)));
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

function fromEnv(): { transcribe: () => Promise<string | undefined>; failures: string[] } {
  const failures: string[] = [];
  const subject = createTranscriberFromEnv((provider, reason) => void failures.push(`${provider}: ${reason}`));
  return { transcribe: async () => (await subject?.transcribe(AUDIO))?.text, failures };
}

test("Groq answers: Gemini is not called", async (t) => {
  env(t, { GROQ_API_KEY: "q", GEMINI_API_KEY: "g" });
  const calls = fakeFetch(t, whisper("x"), english(SAID));
  const { transcribe, failures } = fromEnv();
  assert.equal(await transcribe(), SAID);
  assert.ok(calls.every(({ url }) => url.startsWith("https://api.groq.com/")));
  assert.deepEqual(failures, []);
});

test("Groq fails: Gemini is asked once, and the log names the provider and reason only", async (t) => {
  env(t, { GROQ_API_KEY: "q", GEMINI_API_KEY: "g" });
  const calls = fakeFetch(t, whisper(SAID), new Response("{}", { status: 429 }), gemini(SAID));
  const { transcribe, failures } = fromEnv();
  assert.equal(await transcribe(), SAID);
  assert.match(calls[2]?.url ?? "", /models\/gemini-3\.5-flash:generateContent$/);
  assert.deepEqual(failures, ["Groq: Groq returned 429"]);
});

test("both fail: the error comes out after one Gemini call, both are logged", async (t) => {
  env(t, { GROQ_API_KEY: "q", GEMINI_API_KEY: "g" });
  const calls = fakeFetch(t, new Response("", { status: 500 }), new Response("", { status: 503 }));
  const { transcribe, failures } = fromEnv();
  await assert.rejects(transcribe(), LlmError);
  assert.equal(calls.length, 2);
  assert.deepEqual(failures, ["Groq: Groq returned 500", "Gemini: Gemini returned 503"]);
});

test("silence from Groq is final: Gemini is not asked", async (t) => {
  env(t, { GROQ_API_KEY: "q", GEMINI_API_KEY: "g" });
  const calls = fakeFetch(t, whisper("."));
  assert.equal(await fromEnv().transcribe(), undefined);
  assert.equal(calls.length, 1);
});

test("without a Groq key only Gemini is used, without a Gemini key only Groq, without both nothing", async (t) => {
  env(t, { GROQ_API_KEY: " ", GEMINI_API_KEY: "g" });
  const onlyGemini = fakeFetch(t, gemini(SAID));
  assert.equal(await fromEnv().transcribe(), SAID);
  assert.equal(onlyGemini.length, 1);

  env(t, { GROQ_API_KEY: "q", GEMINI_API_KEY: undefined });
  const onlyGroq = fakeFetch(t, whisper("x"), english(SAID));
  assert.equal(await fromEnv().transcribe(), SAID);
  assert.equal(onlyGroq.length, 2);

  env(t, { GROQ_API_KEY: undefined, GEMINI_API_KEY: undefined });
  assert.equal(createTranscriberFromEnv(() => {}), null);
});
