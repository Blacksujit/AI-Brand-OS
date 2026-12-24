// Run: node --import ./test/alias.mjs --test app/api/quotaRoutes.test.ts
// The four counted routes through their real handlers. Only the network is replaced.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
// Supabase checks a session by asking its user endpoint; a token "user-<id>" belongs to user <id>.
import { sessionCookie, signedIn } from "../../test/fakeSupabase.ts";

process.env.STUDIO_ACCESS_CODES = "ONE:1,TWO:2,CAP:2,FIVE:5,OLD:5:2026-01-01,PEEK:4:2099-12-31";
process.env.FIX_FREE_TOTAL = "3";
process.env.ROAST_FREE_DAILY = "2";
// A Gumroad license key for this product is a Pro code: 30 days, 4 fixes (spec 035 S3).
process.env.GUMROAD_PRO_PRODUCTS = "prod-pro:30:4";
process.env.SUPABASE_URL = "https://ref.supabase.test";
process.env.SUPABASE_ANON_KEY = "anon-test-key";
for (const name of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "QUOTA_NAMESPACE", "QUOTA_HASH_SECRET", "EDGE_SECRET", "GROQ_API_KEY", "MODEL_DAILY_CAP"]) {
  delete process.env[name];
}

type Handler = (request: NextRequest) => Promise<Response>;
const rewrite: Handler = (await import("./fix/rewrite/route.ts")).POST;
const allowance: Handler = (await import("./fix/allowance/route.ts")).POST;
const brief: Handler = (await import("./brief/route.ts")).POST;
const roast: Handler = (await import("./roast/route.ts")).POST;
const studio: Handler = (await import("./studio/generate/route.ts")).POST;
const { pickBriefQuestions } = await import("../../lib/brief/questions.ts");
const { BRIEF_QUESTIONS } = await import("../../lib/prompts/brief.ts");

const POST = "Last year I changed how our team hires. We cut the interviews from six rounds to two and filled four roles in 31 days.";
const WRITTEN = "We cut the interviews from six rounds to two.\n\nWe filled four roles in 31 days.\n\nThat was last year, when I changed how our team hires.";
const QUESTION = { id: "q1", quote: "changed", ask: "What changed?", answer: "We filled four roles in 31 days" };
const MODEL_REPLY = JSON.stringify({
  post: WRITTEN,
  headline: "A headline",
  lines: ["A line"],
  translation: "A translation",
  posts: [{ format: "linkedin", text: WRITTEN }],
});


const realFetch = globalThis.fetch;
const realError = console.error;
let modelCalls = 0;
let modelWorks = true;
let gumroadCalls = 0;

const GUMROAD_URL = "https://api.gumroad.com/";
// Each key is used by one test only: the code book keeps answers for 10 minutes.
const SOLD = "AAAAAAAA-11111111-22222222-33333333";
const SOLD_TODAY = new Date().toISOString();
const REFUNDED = "BBBBBBBB-11111111-22222222-33333333";
const NEVER_SOLD = "CCCCCCCC-11111111-22222222-33333333";
const GUMROAD_DOWN = "DDDDDDDD-11111111-22222222-33333333";

function gumroadAnswer(key: string): Response {
  gumroadCalls++;
  if (key === GUMROAD_DOWN) return new Response("bad gateway", { status: 502 });
  if (key === SOLD) return Response.json({ success: true, purchase: { sale_timestamp: SOLD_TODAY, refunded: false } });
  if (key === REFUNDED) return Response.json({ success: true, purchase: { sale_timestamp: SOLD_TODAY, refunded: true } });
  return Response.json({ success: false, message: "That license does not exist for the provided product." }, { status: 404 });
}

beforeEach(() => {
  modelCalls = 0;
  modelWorks = true;
  process.env.GEMINI_API_KEY = "test-key";
  console.error = () => undefined;
  gumroadCalls = 0;
  globalThis.fetch = signedIn(async (input, init) => {
    if (String(input).startsWith(GUMROAD_URL)) return gumroadAnswer(new URLSearchParams(String(init?.body)).get("license_key") ?? "");
    modelCalls++;
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (!modelWorks) return new Response("{}", { status: 400 });
    return Response.json({ candidates: [{ content: { parts: [{ text: MODEL_REPLY }] } }] });
  });
});
after(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

async function send(handler: Handler, body: object, ip: string, cookie?: string) {
  const request = new NextRequest("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
  const response = await handler(request);
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

const sendRewrite = (ip: string, accessCode?: string, cookie?: string) => send(rewrite, { post: POST, answers: [QUESTION], accessCode }, ip, cookie);
/** A free rewrite by a signed-in account (spec 035 D1). */
const sendFree = (ip: string, user: string) => sendRewrite(ip, undefined, sessionCookie(user));
const sendRoast = (ip: string) => send(roast, { post: POST }, ip);
const sendStudio = (ip: string, accessCode?: string) => send(studio, { pastPosts: POST, shipped: POST, accessCode }, ip);
const sendBrief = (ip: string, accessCode?: string) => {
  const [first] = pickBriefQuestions(BRIEF_QUESTIONS, []);
  return send(brief, { answers: [{ id: first?.id, answer: `${POST} Meera from support now spends one paid trial day with each person.` }], accessCode }, ip);
};

test("10 rewrites at once with 1 fix left: exactly 1 is written (SC-003)", async () => {
  const results = await Promise.all(Array.from({ length: 10 }, () => sendRewrite("10.1.0.1", "one")));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.ok(results.filter((r) => r.status !== 200).every((r) => r.status === 402 && r.body.reason === "used_up"));
});

test("at once, Studio and roasts stay inside their limits too", async () => {
  const runs = await Promise.all(Array.from({ length: 6 }, () => sendStudio("10.1.0.2")));
  assert.equal(runs.filter((r) => r.status === 200).length, 3);
  modelCalls = 0;
  const roasts = await Promise.all(Array.from({ length: 6 }, () => sendRoast("10.1.0.2")));
  assert.ok(roasts.every((r) => r.status === 200));
  assert.equal(roasts.filter((r) => r.body.source === "ai").length, 2);
  // Two model calls per allowed roast (the roast and the judge); refused roasts make none.
  assert.equal(modelCalls, 4);
});

test("signed out, or with a session Supabase rejects, a free rewrite asks for sign-in and calls no model", async () => {
  const signedOut = await sendRewrite("10.2.1.1");
  assert.deepEqual([signedOut.status, signedOut.body.error], [401, "signin"]);
  const forged = await sendRewrite("10.2.1.1", undefined, sessionCookie("victim", "forged-token"));
  assert.deepEqual([forged.status, forged.body.error], [401, "signin"]);
  assert.equal(modelCalls, 0);
});

test("free rewrites count down per account, from any address, and do not reset", async () => {
  for (const [ip, left] of [["10.2.0.1", 2], ["10.2.0.2", 1], ["10.2.0.3", 0]] as const) {
    assert.equal((await sendFree(ip, "acct-a")).body.remaining, left);
  }
  const refused = await sendFree("10.2.0.9", "acct-a");
  assert.deepEqual([refused.status, refused.body.error, refused.body.remaining], [402, "quota", 0]);
  assert.match(String(refused.body.message), /3 free posts/);
  assert.equal((await sendFree("10.2.0.1", "acct-b")).body.remaining, 2);
});

const START = {
  start: "fixed",
  answers: [
    { id: "fixed-1", answer: "Closing the books took 9 days." },
    { id: "fixed-2", answer: "One shared checklist. Boring." },
    { id: "fixed-3", answer: "4 days now. Priya wrote it." },
  ],
};

test("a post from a start card uses the same sign-in and free posts as a rewrite", async () => {
  const signedOut = await send(rewrite, START, "10.2.2.1");
  assert.deepEqual([signedOut.status, signedOut.body.error, modelCalls], [401, "signin", 0]);
  assert.equal((await sendFree("10.2.2.1", "acct-start")).body.remaining, 2);
  const started = await send(rewrite, START, "10.2.2.2", sessionCookie("acct-start"));
  assert.deepEqual([started.status, started.body.remaining, started.body.before], [200, 1, null]);
  assert.match(String(started.body.promptVersion), /^start-/);
});

test("start answers too thin, unreadable or for another card are refused before a post is used", async () => {
  const cookie = sessionCookie("acct-start-bad");
  const thin = await send(rewrite, { ...START, answers: START.answers.slice(1, 2) }, "10.2.2.3", cookie);
  assert.deepEqual([thin.status, thin.body.error], [400, "validation"]);
  const junk = { ...START, answers: [{ id: "fixed-1", answer: "asdf ghjk qwer zxcv asdf hjkl qwer tyui zxcv bnmn sdfg" }] };
  assert.equal((await send(rewrite, junk, "10.2.2.3", cookie)).status, 422);
  assert.equal((await send(rewrite, { ...START, start: "learned" }, "10.2.2.3", cookie)).status, 400);
  assert.equal(modelCalls, 0);
  assert.equal((await sendFree("10.2.2.3", "acct-start-bad")).body.remaining, 2);
});

test("a start card whose model call fails uses no free post", async () => {
  modelWorks = false;
  const cookie = sessionCookie("acct-start-fail");
  for (let i = 0; i < 4; i++) assert.equal((await send(rewrite, START, "10.2.2.4", cookie)).status, 503);
  modelWorks = true;
  const written = await send(rewrite, START, "10.2.2.4", cookie);
  assert.deepEqual([written.status, written.body.remaining], [200, 2]);
});

const sendAllowance = (body: object, cookie?: string) => send(allowance, body, "10.9.0.1", cookie);

test("allowance: signed out or forged, no code -> sign in; nothing counted, no model", async () => {
  const signedOut = await sendAllowance({});
  assert.deepEqual([signedOut.status, signedOut.body.error], [401, "signin"]);
  const forged = await sendAllowance({}, sessionCookie("victim", "forged-token"));
  assert.deepEqual([forged.status, forged.body.error], [401, "signin"]);
  assert.equal(modelCalls, 0);
});

test("allowance: reads the free count the rewrite uses and never takes one", async () => {
  const cookie = sessionCookie("acct-peek");
  assert.deepEqual((await sendAllowance({}, cookie)).body, { plan: "free", remaining: 3, limit: 3 });
  assert.equal((await sendFree("10.9.1.1", "acct-peek")).body.remaining, 2);
  modelCalls = 0;
  for (let i = 0; i < 4; i += 1) {
    const read = await sendAllowance({}, cookie);
    assert.deepEqual([read.status, read.body], [200, { plan: "free", remaining: 2, limit: 3 }]);
  }
  assert.equal(modelCalls, 0);
  assert.equal((await sendFree("10.9.1.2", "acct-peek")).body.remaining, 1);
});

test("allowance: a Pro code shows its own count and end date, signed in or not", async () => {
  await sendRewrite("10.9.2.1", "PEEK");
  const expected = { plan: "pro", remaining: 3, limit: 4, expiresOn: "2099-12-31" };
  assert.deepEqual((await sendAllowance({ accessCode: "peek" })).body, expected);
  assert.deepEqual((await sendAllowance({ accessCode: "PEEK" }, sessionCookie("acct-pro"))).body, expected);
});

test("allowance: an ended code says so, an unknown one is refused, a junk body is a 400", async () => {
  const ended = await sendAllowance({ accessCode: "OLD" });
  assert.deepEqual([ended.status, ended.body], [200, { plan: "expired" }]);
  const unknown = await sendAllowance({ accessCode: "NOPE" });
  assert.deepEqual([unknown.status, unknown.body.error], [400, "code"]);
  const junk = await sendAllowance({ accessCode: "x".repeat(65) });
  assert.deepEqual([junk.status, junk.body.error], [400, "validation"]);
});

test("a spent site-wide model cap refuses before any model call and uses no fix", async () => {
  process.env.MODEL_DAILY_CAP = "0";
  try {
    const capped = await sendRewrite("10.7.0.1", "CAP");
    assert.deepEqual([capped.status, capped.body.error], [503, "unavailable"]);
    assert.match(String(capped.body.message), /limit for today/);
    const roasted = await sendRoast("10.7.0.1");
    assert.deepEqual([roasted.body.source, roasted.body.retryable], ["rules-only", false]);
    assert.equal(modelCalls, 0);
  } finally {
    delete process.env.MODEL_DAILY_CAP;
  }
  assert.equal((await sendRewrite("10.7.0.1", "CAP")).body.remaining, 1);
});

test("a rewrite and a brief draw on one allowance; Studio has its own", async () => {
  assert.equal((await sendRewrite("10.3.0.1", "FIVE")).body.remaining, 4);
  assert.equal((await sendBrief("10.3.0.2", "five")).body.remaining, 3);
  assert.equal((await sendStudio("10.3.0.1", "FIVE")).body.remaining, 4);
});

test("a failed model call, or no model at all, uses nothing on any route (US1 #3)", async () => {
  modelWorks = false;
  const failed = [await sendRewrite("10.4.0.1", "TWO"), await sendBrief("10.4.0.1", "TWO"), await sendStudio("10.4.0.1", "TWO")];
  assert.deepEqual(failed.map((r) => r.status), [503, 503, 502]);
  for (let i = 0; i < 3; i++) assert.equal((await sendRoast("10.4.0.1")).body.source, "rules-only");
  delete process.env.GEMINI_API_KEY;
  const offline = [await sendRewrite("10.4.0.1", "TWO"), await sendBrief("10.4.0.1", "TWO"), await sendStudio("10.4.0.1", "TWO")];
  assert.deepEqual(offline.map((r) => r.status), [503, 503, 503]);
  for (let i = 0; i < 3; i++) assert.equal((await sendRoast("10.4.0.1")).body.source, "rules-only");

  modelWorks = true;
  process.env.GEMINI_API_KEY = "test-key";
  assert.equal((await sendRewrite("10.4.0.1", "TWO")).body.remaining, 1);
  assert.equal((await sendStudio("10.4.0.1", "TWO")).body.remaining, 1);
  assert.deepEqual([(await sendRoast("10.4.0.1")).body.source, (await sendRoast("10.4.0.1")).body.source], ["ai", "ai"]);
});

test("a free visitor's failed rewrites leave every free fix (spec 007 ADR-007)", async () => {
  modelWorks = false;
  // More failures than the free allowance (3): one charged failure would refuse a success below.
  for (let i = 0; i < 4; i++) {
    const failed = await sendFree("10.6.0.1", "acct-fail");
    assert.equal(failed.status, 503);
    assert.equal(failed.body.error, "unavailable");
  }
  modelWorks = true;
  const written = [await sendFree("10.6.0.1", "acct-fail"), await sendFree("10.6.0.1", "acct-fail"), await sendFree("10.6.0.1", "acct-fail")];
  assert.deepEqual(written.map((r) => [r.status, r.body.remaining]), [[200, 2], [200, 1], [200, 0]]);
  assert.equal((await sendFree("10.6.0.1", "acct-fail")).status, 402);
});

test("a rewrite by the backup model uses one fix; when both models refuse it uses none", async () => {
  process.env.GROQ_API_KEY = "test-key";
  const realWarn = console.warn;
  console.warn = () => undefined;
  let groqWorks = false;
  let groqCalls = 0;
  globalThis.fetch = signedIn(async (input) => {
    if (!String(input).startsWith("https://api.groq.com/")) return new Response("{}", { status: 503 });
    groqCalls++;
    if (!groqWorks) return new Response("{}", { status: 503 });
    return Response.json({ choices: [{ message: { content: MODEL_REPLY } }] });
  });
  try {
    assert.equal((await sendFree("10.5.0.1", "acct-groq")).status, 503);
    assert.ok(groqCalls > 0);
    groqWorks = true;
    const written = await sendFree("10.5.0.1", "acct-groq");
    assert.deepEqual([written.status, written.body.remaining], [200, 2]);
  } finally {
    delete process.env.GROQ_API_KEY;
    console.warn = realWarn;
  }
});

test("with an edge secret set, made-up addresses share the sender's allowance (US2 #2)", async () => {
  process.env.EDGE_SECRET = "edge-secret";
  try {
    // Roasts count per address (free rewrites count per account now), so they show whose allowance is spent.
    const sources: unknown[] = [];
    for (const fake of ["203.0.113.1", "203.0.113.2", "203.0.113.3"]) {
      const request = new NextRequest("https://example.test/api", {
        method: "POST",
        headers: { "x-forwarded-for": fake, "cf-connecting-ip": fake, "x-nf-client-connection-ip": "198.51.100.7" },
        body: JSON.stringify({ post: POST }),
      });
      const response = await roast(request);
      sources.push(((await response.json()) as { source: string }).source);
    }
    assert.deepEqual(sources, ["ai", "ai", "rules-only"]);
  } finally {
    delete process.env.EDGE_SECRET;
  }
});

test("roast: a failing model gives a rules-only result, no canned roast, and keeps the user's turn", async () => {
  modelWorks = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const failed = await sendRoast("10.1.0.9");
    assert.equal(failed.status, 200);
    assert.equal(failed.body.source, "rules-only");
    assert.equal(failed.body.retryable, true);
    assert.equal(failed.body.roast.translation, "");
  }
  // ROAST_FREE_DAILY is 2: three failures in a row must not have used it up.
  modelWorks = true;
  const recovered = await sendRoast("10.1.0.9");
  assert.equal(recovered.body.source, "ai");
  assert.equal(recovered.body.retryable, false);
});

test("roast: with the day's roasts used up the answer is rules-only and not retryable", async () => {
  await sendRoast("10.1.0.10");
  await sendRoast("10.1.0.10");
  const over = await sendRoast("10.1.0.10");
  assert.equal(over.body.source, "rules-only");
  assert.equal(over.body.retryable, false);
});

test("roast with the judge on: its label sets the score and its spans come back, only if found in the post", async () => {
  process.env.JUDGE_ENABLED = "true";
  const judged = JSON.stringify({
    label: "specific",
    score: 80,
    spans: [{ text: "changed how our team hires", reason: "plain" }, { text: "words not in the post", reason: "invented" }],
  });
  globalThis.fetch = async (_url, init) => {
    const body = String(init?.body ?? "");
    const reply = body.includes("<<<POST") ? judged : MODEL_REPLY;
    return Response.json({ candidates: [{ content: { parts: [{ text: reply }] } }] });
  };
  try {
    const result = await sendRoast("10.1.0.20");
    assert.equal(result.body.source, "ai");
    assert.equal(result.body.score, 19);
    assert.deepEqual(result.body.judgeSpans, [{ text: "changed how our team hires", reason: "plain" }]);
  } finally {
    delete process.env.JUDGE_ENABLED;
  }
});

test("roast with the judge on but failing: the rules score stays and no spans are invented", async () => {
  process.env.JUDGE_ENABLED = "true";
  globalThis.fetch = async (_url, init) => {
    if (String(init?.body ?? "").includes("<<<POST")) return new Response("{}", { status: 400 });
    return Response.json({ candidates: [{ content: { parts: [{ text: MODEL_REPLY }] } }] });
  };
  try {
    const result = await sendRoast("10.1.0.21");
    assert.equal(result.body.source, "ai");
    assert.deepEqual(result.body.judgeSpans, []);
  } finally {
    delete process.env.JUDGE_ENABLED;
  }
});

test("a Gumroad license key is a Pro code on every route: counted per key, ending 30 days from the sale", async () => {
  const lastDay = new Date(Date.parse(SOLD_TODAY.slice(0, 10)) + 29 * 86_400_000).toISOString().slice(0, 10);
  // No sign-in needed: Pro counts per code.
  assert.equal((await sendRewrite("10.11.0.1", SOLD.toLowerCase())).body.remaining, 3);
  assert.equal((await sendBrief("10.11.0.2", SOLD)).body.remaining, 2);
  assert.deepEqual((await sendAllowance({ accessCode: SOLD })).body, { plan: "pro", remaining: 2, limit: 4, expiresOn: lastDay });
  assert.equal(gumroadCalls, 1, "Gumroad is asked once, then the answer is kept");
});

test("a refunded or never-sold Gumroad key is refused like an unknown code and calls no model", async () => {
  for (const key of [REFUNDED, NEVER_SOLD]) {
    const result = await sendRewrite("10.11.1.1", key);
    assert.deepEqual([result.status, result.body.error, result.body.reason], [400, "code", "unknown"]);
    assert.equal((await sendBrief("10.11.1.1", key)).status, 402);
  }
  assert.equal(modelCalls, 0);
});

test("when Gumroad can't answer, a key gets 'try again' on every route: never Pro, never the free path", async () => {
  const rewritten = await sendRewrite("10.11.2.1", GUMROAD_DOWN, sessionCookie("acct-gumroad-down"));
  assert.deepEqual([rewritten.status, rewritten.body.error], [503, "unavailable"]);
  assert.match(String(rewritten.body.message), /check your code/);
  const briefed = await sendBrief("10.11.2.1", GUMROAD_DOWN);
  assert.deepEqual([briefed.status, briefed.body.error], [503, "unavailable"]);
  const allowed = await sendAllowance({ accessCode: GUMROAD_DOWN });
  assert.deepEqual([allowed.status, allowed.body.message], [503, rewritten.body.message]);
  assert.equal(modelCalls, 0);
  // The failed check took none of the account's free rewrites.
  assert.equal((await sendFree("10.11.2.1", "acct-gumroad-down")).body.remaining, 2);
});
