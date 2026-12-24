// Run: npm test
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { BackupLlm } from "./backup.ts";
import { modelDeadline, withDeadline } from "./deadline.ts";
import { isBusy } from "./busy.ts";
import { createRewriteLlmFromEnv } from "./fromEnv.ts";
import { GroqTextClient } from "./groqText.ts";
import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "./types.ts";
import { FixCoach } from "../fix/coach.ts";
import { SOURCE_LEXICON } from "../sources/defaults.ts";

const REQUEST: CompletionRequest = { system: "s", user: "u", json: true, temperature: 0.6 };
const BUDGET = { totalMs: 27_000, backupMs: 6_000 };

type Reply = string | Error;

interface Scripted extends LlmClient {
  calls: CompletionRequest[];
}

/** Gives each reply in turn and repeats the last one; every call takes `ms` on the fake clock. */
function setup(primaryReplies: Reply[], backupReplies: Reply[], { primaryMs = 0, backupMs = 0 } = {}) {
  let clock = 0;
  const scripted = (replies: Reply[], ms: number): Scripted => {
    const calls: CompletionRequest[] = [];
    return {
      calls,
      async complete(request) {
        calls.push(request);
        clock += ms;
        const reply = replies[Math.min(calls.length, replies.length) - 1];
        if (reply === undefined || reply instanceof Error) throw reply ?? new Error("no reply scripted");
        return reply;
      },
    };
  };
  const primary = scripted(primaryReplies, primaryMs);
  const backup = scripted(backupReplies, backupMs);
  const log: string[] = [];
  const llm = new BackupLlm({ primary, backup, ...BUDGET, now: () => clock, onEvent: (message) => log.push(message) });
  return { llm, primary, backup, log, pass: (ms: number) => (clock += ms) };
}

const BUSY = new LlmError("Gemini returned 503", 503);

test("the backup isn't asked while the first model answers", async () => {
  const { llm, backup, log } = setup(["first"], ["second"]);
  assert.equal(await llm.complete(REQUEST), "first");
  assert.deepEqual([backup.calls.length, log], [0, []]);
});

test("a busy or used-up first model is replaced at once, for the rest of the request", async () => {
  for (const error of [BUSY, new LlmError("busy", 429), new DailyLimitError("used up")]) {
    const { llm, primary, backup, log } = setup([error], ["second"]);
    assert.equal(await llm.complete(REQUEST), "second");
    assert.equal(await llm.complete(REQUEST), "second");
    assert.deepEqual([primary.calls.length, backup.calls.length, log.length], [1, 2, 1]);
    assert.equal(backup.calls[0]?.user, REQUEST.user);
    assert.equal(backup.calls[0]?.temperature, REQUEST.temperature);
  }
});

test("text goes to the backup only for load or limits, not for other failures", async () => {
  for (const error of [new LlmError("timeout"), new LlmError("bad request", 400), new LlmError("server error", 500)]) {
    const { llm, backup } = setup([error], ["second"]);
    await assert.rejects(llm.complete(REQUEST), error);
    assert.equal(backup.calls.length, 0);
  }
});

test("a timeout goes to the backup only when the caller opted in", async () => {
  const slow = new LlmError("The operation was aborted due to timeout", undefined, true);
  const off = setup([slow], ["second"]);
  await assert.rejects(off.llm.complete(REQUEST), slow);
  assert.equal(off.backup.calls.length, 0);

  let clock = 0;
  const primary: LlmClient = { complete: async () => { clock += 7_000; throw slow; } };
  const backup: LlmClient = { complete: async () => "second" };
  const log: string[] = [];
  const llm = new BackupLlm({ primary, backup, totalMs: 15_000, backupMs: 6_000, alsoOnTimeout: true, now: () => clock, onEvent: (m) => log.push(m) });
  assert.equal(await llm.complete(REQUEST), "second");
  assert.equal(log.length, 1);
});

test("an opted-in timeout with no time left for the backup still fails with the timeout", async () => {
  const slow = new LlmError("timeout", undefined, true);
  let clock = 0;
  const primary: LlmClient = { complete: async () => { clock += 14_500; throw slow; } };
  const backup: LlmClient = { complete: async () => "second" };
  const llm = new BackupLlm({ primary, backup, totalMs: 15_000, backupMs: 6_000, alsoOnTimeout: true, now: () => clock, onEvent: () => {} });
  await assert.rejects(llm.complete(REQUEST), slow);
});

test("when the backup fails too, the first model's error counts and it is asked again next time", async () => {
  for (const failure of [new LlmError("bad key", 401), new LlmError("model gone", 404), new LlmError("busy", 429), new LlmError("timeout")]) {
    const { llm, primary, log } = setup([BUSY, "first"], [failure]);
    await assert.rejects(llm.complete(REQUEST), BUSY);
    assert.equal(await llm.complete(REQUEST), "first");
    assert.equal(primary.calls.length, 2);
    assert.ok(log.some((line) => line.includes(failure.message)));
  }
});

test("a backup that fails after it has answered hands over to the first model", async () => {
  const gone = new LlmError("bad gateway", 502);
  const { llm, primary } = setup([BUSY, "first"], ["second", gone]);
  assert.equal(await llm.complete(REQUEST), "second");
  assert.equal(await llm.complete(REQUEST), "first");
  assert.equal(primary.calls.length, 2);
});

test("day used up and backup only busy: the visitor is told to try in a minute, not tomorrow", async () => {
  const day = new DailyLimitError("used up");
  const busy = setup([day], [new LlmError("busy", 429)]);
  await assert.rejects(busy.llm.complete(REQUEST), (error: unknown) => isBusy(error));
  const both = setup([day], [new DailyLimitError("also used up")]);
  await assert.rejects(both.llm.complete(REQUEST), DailyLimitError);
});

test("no call may run past the request's budget", async () => {
  const { llm, primary, backup, pass } = setup([BUSY], [new LlmError("timeout")]);
  await assert.rejects(llm.complete(REQUEST));
  assert.equal(primary.calls[0]?.timeoutMs, 27_000);
  assert.equal(backup.calls[0]?.timeoutMs, 6_000);
  pass(25_000);
  await assert.rejects(llm.complete(REQUEST));
  assert.equal(primary.calls[1]?.timeoutMs, 2_000);
  assert.equal(backup.calls[1]?.timeoutMs, 2_000);
  pass(1_500);
  await assert.rejects(llm.complete(REQUEST));
  assert.equal(backup.calls.length, 2);
});

test("a rewrite gets through on the backup without waiting, even with the day used up", async () => {
  const draft = JSON.stringify({ post: "We cut onboarding from 14 days to 4.\n\nThe team did it in June." });
  for (const error of [BUSY, new DailyLimitError("used up")]) {
    const { llm } = setup([error], [draft]);
    const waits: number[] = [];
    const coach = new FixCoach(llm, SOURCE_LEXICON, async (ms) => void waits.push(ms));
    const outcome = await coach.rewrite("We cut onboarding from 14 days to 4. The team did it in June.", []);
    assert.ok(outcome.post.includes("14 days to 4"));
    assert.deepEqual(waits, []);
  }
});

// Groq over HTTP (fake fetch)

function mockFetch(t: TestContext, reply: () => Response | Promise<Response>): { url: string; init: RequestInit }[] {
  const seen: { url: string; init: RequestInit }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    return reply();
  });
  return seen;
}

const groq = (): GroqTextClient => new GroqTextClient({ apiKey: "secret-key", model: "m", timeoutMs: 1_000 });

test("Groq gets the prompt and returns the text", async (t) => {
  const seen = mockFetch(t, () => Response.json({ choices: [{ message: { content: "hello" } }] }));
  assert.equal(await groq().complete(REQUEST), "hello");
  const body = JSON.parse(String(seen[0]?.init.body));
  assert.equal(body.model, "m");
  assert.deepEqual(body.messages, [{ role: "system", content: "s" }, { role: "user", content: "u" }]);
  assert.deepEqual(body.response_format, { type: "json_object" });
});

test("a long Groq limit counts as the day's, a short one as busy", async (t) => {
  for (const [retryAfter, daily] of [["7", false], ["60", false], ["1800", true], [undefined, false], ["soon", false]] as const) {
    mockFetch(t, () => new Response("{}", { status: 429, headers: retryAfter ? { "retry-after": retryAfter } : {} }));
    await assert.rejects(groq().complete(REQUEST), (error: unknown) => {
      assert.equal(error instanceof DailyLimitError, daily);
      assert.equal(isBusy(error), !daily);
      return true;
    });
  }
});

test("every Groq failure is an LlmError that quotes neither the author nor the key", async (t) => {
  const replies: (() => Response | Promise<Response>)[] = [
    () => new Response('{"error":{"failed_generation":"author text"}}', { status: 400 }),
    () => new Response("author text", { status: 200 }),
    () => Response.json(null),
    () => Response.json({ choices: [] }),
    () => Promise.reject(new TypeError("author text secret-key")),
  ];
  for (const reply of replies) {
    mockFetch(t, reply);
    await assert.rejects(groq().complete(REQUEST), (error: unknown) => {
      assert.ok(error instanceof LlmError);
      assert.doesNotMatch(error.message, /author text|secret-key/);
      return true;
    });
  }
});

test("without a Groq key nothing is sent to Groq", async (t) => {
  const { GEMINI_API_KEY, GROQ_API_KEY } = process.env;
  t.after(() => {
    for (const [name, value] of Object.entries({ GEMINI_API_KEY, GROQ_API_KEY })) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  const hosts = async (): Promise<string[]> => {
    const seen = mockFetch(t, () => new Response("", { status: 503 }));
    await assert.rejects(createRewriteLlmFromEnv(() => {}, Date.now() + 28_500)!.complete(REQUEST));
    return seen.map(({ url }) => new URL(url).host);
  };
  process.env.GEMINI_API_KEY = "g";
  process.env.GROQ_API_KEY = " ";
  assert.deepEqual(await hosts(), ["generativelanguage.googleapis.com", "generativelanguage.googleapis.com"]);
  process.env.GROQ_API_KEY = "q";
  assert.deepEqual(await hosts(), ["generativelanguage.googleapis.com", "generativelanguage.googleapis.com", "api.groq.com"]);
  delete process.env.GEMINI_API_KEY;
  assert.equal(createRewriteLlmFromEnv(() => {}, Date.now() + 28_500), null);
});

test("time spent before the model comes out of the model's time", async () => {
  const seen: (number | undefined)[] = [];
  const llm: LlmClient = {
    async complete(request) {
      seen.push(request.timeoutMs);
      return "ok";
    },
  };
  let clock = 8_000; // two slow Gumroad checks
  const capped = withDeadline(llm, modelDeadline(0), () => clock);
  await capped.complete(REQUEST);
  await capped.complete({ ...REQUEST, timeoutMs: 5_000 });
  clock = 40_000;
  await capped.complete(REQUEST);
  assert.deepEqual(seen, [20_500, 5_000, 1]);
});

for (const groqKey of ["", "groq"]) {
  test(`a rewrite started late stops at its deadline, ${groqKey ? "with" : "without"} a backup`, async (t) => {
    const before = { gemini: process.env.GEMINI_API_KEY, groq: process.env.GROQ_API_KEY };
    process.env.GEMINI_API_KEY = "test";
    process.env.GROQ_API_KEY = groqKey;
    t.after(() => {
      for (const [name, value] of [["GEMINI_API_KEY", before.gemini], ["GROQ_API_KEY", before.groq]] as const) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    });
    // Never answers until the client's own time limit aborts it. The timer keeps Node alive while it waits.
    t.mock.method(globalThis, "fetch", (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        const alive = setTimeout(() => reject(new Error("no time limit applied")), 3_000);
        init.signal!.addEventListener("abort", () => {
          clearTimeout(alive);
          reject(init.signal!.reason);
        });
      }),
    );
    const started = Date.now();
    await assert.rejects(createRewriteLlmFromEnv(() => {}, started + 200)!.complete(REQUEST), (error: unknown) => {
      assert.doesNotMatch(String(error), /no time limit applied/);
      return true;
    });
    assert.ok(Date.now() - started < 2_000);
  });
}
