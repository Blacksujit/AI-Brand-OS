// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { SecondModelLlm } from "./secondModel.ts";
import { createLlmFromEnv } from "./fromEnv.ts";
import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "./types.ts";

const REQUEST: CompletionRequest = { system: "s", user: "u", json: true };
const BUSY = new LlmError("Gemini returned 429", 429);
const DAILY = new DailyLimitError("used up");

function setup(first: string | Error, second: string | Error, firstMs = 0) {
  let clock = 0;
  const asked: CompletionRequest[] = [];
  const client = (reply: string | Error, ms: number, seen?: CompletionRequest[]): LlmClient => ({
    async complete(request) {
      seen?.push(request);
      clock += ms;
      if (reply instanceof Error) throw reply;
      return reply;
    },
  });
  const llm = new SecondModelLlm({ first: client(first, firstMs), second: client(second, 0, asked), timeoutMs: 8_000, now: () => clock });
  return { llm, asked };
}

test("the second model answers when the first is busy or used up, in the time that is left", async () => {
  for (const refusal of [BUSY, new LlmError("busy", 503), DAILY]) {
    const { llm, asked } = setup(refusal, "second", 3_000);
    assert.equal(await llm.complete(REQUEST), "second");
    assert.deepEqual(asked.map((r) => r.timeoutMs), [5_000]);
  }
});

test("the second model isn't asked after an answer, another failure, or with no time left", async () => {
  const fine = setup("first", "second");
  assert.equal(await fine.llm.complete(REQUEST), "first");
  const broken = setup(new LlmError("bad request", 400), "second");
  await assert.rejects(broken.llm.complete(REQUEST), /bad request/);
  const late = setup(BUSY, "second", 7_500);
  await assert.rejects(late.llm.complete(REQUEST), BUSY);
  assert.deepEqual([fine.asked.length, broken.asked.length, late.asked.length], [0, 0, 0]);
});

test("both refusing says busy unless both are used up for the day", async () => {
  await assert.rejects(setup(DAILY, BUSY).llm.complete(REQUEST), BUSY);
  await assert.rejects(setup(DAILY, new DailyLimitError("also")).llm.complete(REQUEST), DAILY);
  await assert.rejects(setup(BUSY, new LlmError("bad request", 400)).llm.complete(REQUEST), BUSY);
});

test("the configured client moves to another Gemini model on a 429, unless GEMINI_MODEL picks one", async (t) => {
  const saved = { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, fetch: globalThis.fetch };
  const restore = (name: string, value?: string) => (value === undefined ? delete process.env[name] : (process.env[name] = value));
  t.after(() => {
    restore("GEMINI_API_KEY", saved.key);
    restore("GEMINI_MODEL", saved.model);
    globalThis.fetch = saved.fetch;
  });
  process.env.GEMINI_API_KEY = "k";
  delete process.env.GEMINI_MODEL;
  const urls: string[] = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (urls.length !== 2) return new Response("{}", { status: 429 });
    return Response.json({ candidates: [{ content: { parts: [{ text: "hi" }] } }] });
  };
  assert.equal(await createLlmFromEnv(8_000)?.complete(REQUEST), "hi");
  assert.equal(new Set(urls).size, 2);

  process.env.GEMINI_MODEL = "only-this";
  await assert.rejects(createLlmFromEnv(8_000)!.complete(REQUEST), /429/);
  assert.equal(urls.length, 3);
});
