// Run: node --import ./test/alias.mjs --test lib/quota/upstashStore.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { UpstashQuotaStore } from "./upstashStore.ts";

const TOKEN = "top-secret-token";
const KEY = { id: "live:fix:abc", expiresAt: 1_797_000_000 };

interface Call {
  url: string;
  init: RequestInit;
}

function setup(answer: (call: Call) => Promise<Response> | Response, timeoutMs = 1_000) {
  const calls: Call[] = [];
  const store = new UpstashQuotaStore({
    url: "https://db.example.test/",
    token: TOKEN,
    timeoutMs,
    fetch: async (url, init = {}) => {
      const call = { url: String(url), init };
      calls.push(call);
      return answer(call);
    },
  });
  return { calls, store };
}

const body = (call: Call | undefined): unknown => JSON.parse(String(call?.init.body));

test("adds 1 and sets the expiry in one transaction, then takes 1 back", async () => {
  const { calls, store } = setup((call) =>
    call.url.endsWith("/multi-exec") ? Response.json([{ result: 7 }, { result: 1 }]) : Response.json({ result: 6 }),
  );
  const added = await store.add(KEY);
  assert.equal(added.count, 7);
  assert.equal(calls[0]?.url, "https://db.example.test/multi-exec");
  assert.deepEqual(body(calls[0]), [["INCR", KEY.id], ["EXPIREAT", KEY.id, KEY.expiresAt]]);
  await added.undo();
  assert.equal(calls[1]?.url, "https://db.example.test/");
  assert.deepEqual(body(calls[1]), ["DECR", KEY.id]);
  for (const { init } of calls) {
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${TOKEN}`);
    // Next.js can cache fetch; a cached count would be wrong.
    assert.equal(init.cache, "no-store");
  }
});

test("a count that never expires gets no expiry", async () => {
  const { calls, store } = setup(() => Response.json([{ result: 1 }]));
  assert.equal((await store.add({ id: KEY.id, expiresAt: null })).count, 1);
  assert.deepEqual(body(calls[0]), [["INCR", KEY.id]]);
});

test("every bad answer throws, and no error names the token or the key", async () => {
  const bad: [string, () => Promise<Response> | Response][] = [
    ["HTTP error", () => Response.json({ error: `WRONGPASS ${TOKEN}` }, { status: 401 })],
    ["error in a 200", () => Response.json({ error: `ERR max requests ${KEY.id}` })],
    ["first command failed", () => Response.json([{ error: "ERR not an integer" }, { result: 1 }])],
    ["expiry failed", () => Response.json([{ result: 1 }, { error: "ERR" }])],
    ["too few results", () => Response.json([{ result: 1 }])],
    ["not a number", () => Response.json([{ result: "7" }, { result: 1 }])],
    ["bad JSON", () => new Response("<html>")],
    ["null", () => Response.json(null)],
    ["network", () => Promise.reject(new TypeError(`Headers: "Bearer ${TOKEN}" is invalid`))],
  ];
  for (const [name, answer] of bad) {
    await assert.rejects(setup(answer).store.add(KEY), (error: Error) => {
      assert.ok(!`${error.message} ${error.stack} ${String(error.cause)}`.includes(TOKEN), name);
      assert.ok(!error.message.includes(KEY.id), name);
      return true;
    }, name);
  }
});

test("a failed undo throws", async () => {
  const { store } = setup((call) => (call.url.endsWith("/multi-exec") ? Response.json([{ result: 1 }, { result: 1 }]) : new Response("", { status: 500 })));
  const added = await store.add(KEY);
  await assert.rejects(added.undo(), /HTTP 500/);
});

test("peek reads the count with one GET and changes nothing; a missing key is 0", async () => {
  const { calls, store } = setup((call) => Response.json({ result: JSON.parse(String(call.init.body))[1] === KEY.id ? "4" : null }));
  assert.equal(await store.peek(KEY), 4);
  assert.deepEqual(body(calls[0]), ["GET", KEY.id]);
  assert.equal(calls[0]?.url, "https://db.example.test/");
  assert.equal(await store.peek({ id: "live:fix:none", expiresAt: null }), 0);
  assert.equal(calls.length, 2);
});

test("peek refuses an answer that is not a count, without echoing it", async () => {
  for (const result of ["abc", "-1", "1.5", 7, { x: 1 }]) {
    const { store } = setup(() => Response.json({ result }));
    await assert.rejects(store.peek(KEY), (error: Error) => error.message === "Usage store: unexpected answer");
  }
  const { store } = setup(() => new Response("no", { status: 500 }));
  await assert.rejects(store.peek(KEY), /HTTP 500/);
});

test("a store that hangs is given up on, before or during the answer", async () => {
  const hangs = (signal: AbortSignal | null | undefined) =>
    new Promise<never>((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason)));
  // AbortSignal.timeout alone doesn't keep node running.
  const alive = setInterval(() => undefined, 50);
  try {
    await assert.rejects(setup((call) => hangs(call.init.signal), 30).store.add(KEY), /timed out/);
    const slowBody = (call: Call) =>
      new Response(new ReadableStream({ start: (c) => call.init.signal?.addEventListener("abort", () => c.error(call.init.signal?.reason)) }));
    await assert.rejects(setup(slowBody, 30).store.add(KEY), /timed out/);
  } finally {
    clearInterval(alive);
  }
});
