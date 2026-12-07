// Run: node --import ./test/alias.mjs --test lib/talk/talk.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { GeminiClient } from "../llm/gemini.ts";
import { LlmError, type CompletionRequest, type LlmClient } from "../llm/types.ts";
import { TALK_PROMPT_VERSION } from "../prompts/talk.ts";
import { MemoryQuotaStore, QuotaGuard } from "../studio/quota.ts";
import { TALK_MESSAGES } from "./copy.ts";
import { TALK_LIMITS } from "./schema.ts";
import { TalkService, type TalkDeps } from "./service.ts";
import { Transcriber } from "./transcriber.ts";

const AUDIO = { mimeType: "audio/webm", bytes: new Uint8Array([1, 2, 3]) } as const;
const SAID = "I cut Meera's invoicing from 14 days to 4.";
const heard = (english: string): string => JSON.stringify({ heard: true, language: "hinglish", original: "जो कहा", english });
const NOTHING = JSON.stringify({ heard: false, english: "" });

/** Plays the replies in order; an Error is thrown. Asking for more than it has is a test failure. */
class FakeLlm implements LlmClient {
  readonly requests: CompletionRequest[] = [];
  private readonly replies: (string | Error)[];

  constructor(...replies: (string | Error)[]) {
    this.replies = replies;
  }

  async complete(request: CompletionRequest): Promise<string> {
    this.requests.push(request);
    const reply = this.replies[this.requests.length - 1];
    if (reply === undefined) throw new Error("the model was called too often");
    if (reply instanceof Error) throw reply;
    return reply;
  }
}

function transcriber(llm: LlmClient): { transcribe: () => Promise<string | null>; waits: number[] } {
  const waits: number[] = [];
  const subject = new Transcriber(llm, async (ms) => void waits.push(ms));
  return { transcribe: () => subject.transcribe(AUDIO), waits };
}

// Transcriber

test("the audio goes to the model as base64 and the English text comes back", async () => {
  const llm = new FakeLlm(heard(`  ${SAID} `));
  assert.equal(await transcriber(llm).transcribe(), SAID);
  assert.deepEqual(llm.requests[0]?.audio, { mimeType: "audio/webm", data: "AQID" });
  assert.equal(llm.requests[0]?.json, true);
});

test("nothing heard is null, even when the model adds text or says it heard a blank", async () => {
  for (const reply of [NOTHING, JSON.stringify({ heard: false, english: "Thank you." }), heard("  ")]) {
    assert.equal(await transcriber(new FakeLlm(reply)).transcribe(), null);
  }
});

test("a reply in the wrong shape fails and is not retried", async () => {
  for (const reply of ["not json", "{}", JSON.stringify({ heard: true }), JSON.stringify({ english: SAID })]) {
    const llm = new FakeLlm(reply, heard(SAID));
    await assert.rejects(transcriber(llm).transcribe());
    assert.equal(llm.requests.length, 1, reply);
  }
});

test("text over the limit is cut between words", async () => {
  const text = await transcriber(new FakeLlm(heard("seven77 ".repeat(1000)))).transcribe();
  assert.ok(text && text.length <= TALK_LIMITS.textMax && text.length > TALK_LIMITS.textMax - 10);
  assert.ok(text.endsWith(" seven77"));
});

test("429 and 503 are retried once, after a wait", async () => {
  for (const status of [429, 503]) {
    const llm = new FakeLlm(new LlmError("busy", status), heard(SAID));
    const subject = transcriber(llm);
    assert.equal(await subject.transcribe(), SAID);
    assert.deepEqual(subject.waits, [TALK_LIMITS.retryDelayMs]);
  }
});

test("there is never a second retry", async () => {
  const llm = new FakeLlm(new LlmError("busy", 503), new LlmError("busy", 503), heard(SAID));
  await assert.rejects(transcriber(llm).transcribe(), { status: 503 });
  assert.equal(llm.requests.length, 2);
});

test("other failures, and a timeout, are not retried", async () => {
  for (const error of [new LlmError("bad", 400), new LlmError("down", 500), new LlmError("timed out")]) {
    const llm = new FakeLlm(error, heard(SAID));
    await assert.rejects(transcriber(llm).transcribe());
    assert.equal(llm.requests.length, 1);
  }
});

// Gemini request

async function sentBody(t: { mock: { method: typeof import("node:test").mock.method } }, request: CompletionRequest): Promise<unknown> {
  let body: unknown;
  t.mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return Response.json({ candidates: [{ content: { parts: [{ text: "ok" }] } }] });
  });
  await new GeminiClient({ apiKey: "k", model: "m", timeoutMs: 1000 }).complete(request);
  return body;
}

test("a text request to Gemini is the same as before audio existed", async (t) => {
  assert.deepEqual(await sentBody(t, { system: "s", user: "u", json: true }), {
    systemInstruction: { parts: [{ text: "s" }] },
    contents: [{ role: "user", parts: [{ text: "u" }] }],
    generationConfig: { temperature: 0.8, responseMimeType: "application/json" },
  });
});

test("audio is sent to Gemini inline, next to the text", async (t) => {
  const audio = { mimeType: "audio/mp4", data: "AQID" };
  const body = (await sentBody(t, { system: "s", user: "u", json: true, temperature: 0, audio })) as {
    contents: unknown;
    generationConfig: { temperature: number };
  };
  assert.deepEqual(body.contents, [{ role: "user", parts: [{ inlineData: audio }, { text: "u" }] }]);
  assert.equal(body.generationConfig.temperature, 0);
});

// Service: what POST /api/transcribe answers

const NOW = new Date("2026-12-14T10:00:00Z");

function service(llm: LlmClient | null, limit = 20): { run: (type?: string | null, bytes?: Uint8Array, ip?: string) => ReturnType<TalkService["run"]>; logged: string[] } {
  const logged: string[] = [];
  const deps: TalkDeps = {
    quota: new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: limit, accessCodes: new Map() }),
    transcriber: llm && new Transcriber(llm, async () => {}),
    onModelError: (reason) => void logged.push(reason),
  };
  const subject = new TalkService(deps);
  return { run: (type = "audio/webm", bytes = AUDIO.bytes, ip = "1.1.1.1") => subject.run(type, bytes, ip, NOW), logged };
}

test("200: the text and the prompt version", async () => {
  const llm = new FakeLlm(heard(SAID));
  assert.deepEqual(await service(llm).run("audio/webm;codecs=opus"), {
    status: 200,
    body: { text: SAID, promptVersion: TALK_PROMPT_VERSION },
  });
  assert.equal(llm.requests[0]?.audio?.mimeType, "audio/webm");
});

test("400: wrong type, empty or too big, without a model call", async () => {
  const llm = new FakeLlm();
  const { run } = service(llm);
  const results = [
    await run("audio/wav"),
    await run(null),
    await run("audio/webm", new Uint8Array()),
    await run("audio/mp4", new Uint8Array(TALK_LIMITS.audioMaxBytes + 1)),
  ];
  for (const { status, body } of results) {
    assert.equal(status, 400);
    assert.equal("error" in body && body.error, "validation");
  }
  assert.equal(llm.requests.length, 0);
});

test("the largest allowed recording is accepted", async () => {
  const { status } = await service(new FakeLlm(heard(SAID))).run("audio/mp4", new Uint8Array(TALK_LIMITS.audioMaxBytes));
  assert.equal(status, 200);
});

test("422: nothing heard", async () => {
  assert.deepEqual(await service(new FakeLlm(NOTHING)).run(), {
    status: 422,
    body: { error: "not_heard", message: TALK_MESSAGES.notHeard },
  });
});

test("429: the daily cap counts silence too, and is per address", async () => {
  const { run } = service(new FakeLlm(heard(SAID), NOTHING, heard(SAID)), 2);
  await run();
  await run();
  assert.deepEqual(await run(), { status: 429, body: { error: "limit", message: TALK_MESSAGES.limit } });
  assert.equal((await run("audio/webm", AUDIO.bytes, "2.2.2.2")).status, 200);
});

test("503: no key, or the model failed; a failure doesn't count and its log has no transcript", async () => {
  assert.deepEqual(await service(null).run(), { status: 503, body: { error: "unavailable", message: TALK_MESSAGES.offline } });

  const { run, logged } = service(new FakeLlm(`{"heard":true,"english":"${SAID}`, new LlmError("Gemini returned 500", 500), heard(SAID)), 1);
  for (let i = 0; i < 2; i += 1) {
    assert.deepEqual(await run(), { status: 503, body: { error: "unavailable", message: TALK_MESSAGES.failed } });
  }
  assert.equal((await run()).status, 200);
  assert.equal(logged.length, 2);
  assert.ok(!logged.join().includes("Meera"));
});
