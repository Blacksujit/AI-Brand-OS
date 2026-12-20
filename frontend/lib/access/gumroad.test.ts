import { test } from "node:test";
import assert from "node:assert/strict";
import { CodeCheckUnavailableError, GumroadCodeBook, isGumroadKey, parseGumroadProducts } from "./gumroad.ts";

const KEY = "85DB562A-C11D4B06-A2335A6B-8C079166";
const PRODUCT = "_gUHim89ttML_azwPHA50w==";
const NOW = new Date("2026-12-21T10:00:00Z");

interface Call {
  url: string;
  body: URLSearchParams;
}

function gumroad(reply: (body: URLSearchParams) => { status: number; json: unknown }) {
  const calls: Call[] = [];
  const fetchFn = (async (url: string | URL, init?: RequestInit) => {
    const body = new URLSearchParams(String(init?.body ?? ""));
    calls.push({ url: String(url), body });
    const { status, json } = reply(body);
    return new Response(JSON.stringify(json), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { calls, fetchFn };
}

function sale(overrides: Record<string, unknown> = {}) {
  return {
    status: 200,
    json: {
      success: true,
      purchase: { sale_timestamp: "2026-12-20T18:30:00Z", refunded: false, disputed: false, chargebacked: false, ...overrides },
    },
  };
}

function book(fetchFn: typeof fetch, now: () => number = () => NOW.getTime()) {
  return new GumroadCodeBook({ fetch: fetchFn, products: parseGumroadProducts(`${PRODUCT}:30:200`), now, timeoutMs: 1000 });
}

test("only Gumroad-shaped keys are sent to Gumroad", () => {
  assert.equal(isGumroadKey(KEY), true);
  assert.equal(isGumroadKey(KEY.toLowerCase()), true);
  assert.equal(isGumroadKey("PS-EXAM-PLE1-CODE"), false);
  assert.equal(isGumroadKey(`${KEY}&product_id=x`), false);
});

test("product settings parse; bad entries are skipped", () => {
  const products = parseGumroadProducts(`${PRODUCT}:30:200, bad, x:0:5, y:30:abc`);
  assert.deepEqual([...products.entries()], [[PRODUCT, { days: 30, limit: 200 }]]);
  assert.equal(parseGumroadProducts(undefined).size, 0);
});

test("a paid key gives Pro for 30 days from the sale day, without counting a use on Gumroad", async () => {
  const { calls, fetchFn } = gumroad(() => sale());
  const code = await book(fetchFn).lookup(KEY.toLowerCase(), NOW);
  assert.deepEqual(code, { limit: 200, expiresOn: "2027-01-18" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]!.url, "https://api.gumroad.com/v2/licenses/verify");
  assert.equal(calls[0]!.body.get("product_id"), PRODUCT);
  assert.equal(calls[0]!.body.get("license_key"), KEY);
  assert.equal(calls[0]!.body.get("increment_uses_count"), "false");
});

test("refunded, disputed or charged-back keys are refused", async () => {
  for (const flag of ["refunded", "disputed", "chargebacked"]) {
    const { fetchFn } = gumroad(() => sale({ [flag]: true }));
    assert.equal(await book(fetchFn).lookup(KEY, NOW), undefined, flag);
  }
});

test("an unknown key is refused and other codes never reach Gumroad", async () => {
  const { calls, fetchFn } = gumroad(() => ({ status: 404, json: { success: false, message: "That license does not exist" } }));
  const codes = book(fetchFn);
  assert.equal(await codes.lookup(KEY, NOW), undefined);
  assert.equal(await codes.lookup("PS-EXAM-PLE1-CODE", NOW), undefined);
  assert.equal(calls.length, 1);
});

test("answers are kept for 10 minutes, then checked again so a refund takes effect", async () => {
  let clock = NOW.getTime();
  let refunded = false;
  const { calls, fetchFn } = gumroad(() => sale({ refunded }));
  const codes = book(fetchFn, () => clock);
  assert.ok(await codes.lookup(KEY, NOW));
  refunded = true;
  assert.ok(await codes.lookup(KEY, NOW));
  assert.equal(calls.length, 1);
  clock += 10 * 60_000 + 1;
  assert.equal(await codes.lookup(KEY, NOW), undefined);
  assert.equal(calls.length, 2);
});

test("Gumroad down or odd replies: the check says so and nothing is remembered", async () => {
  let down = true;
  const { calls, fetchFn } = gumroad(() => (down ? { status: 503, json: {} } : sale()));
  const codes = book(fetchFn);
  await assert.rejects(codes.lookup(KEY, NOW), CodeCheckUnavailableError);
  down = false;
  assert.ok(await codes.lookup(KEY, NOW));
  assert.equal(calls.length, 2);

  const garbage = gumroad(() => ({ status: 200, json: { success: true, purchase: { sale_timestamp: "not a date" } } }));
  await assert.rejects(book(garbage.fetchFn).lookup(KEY, NOW), CodeCheckUnavailableError);

  const thrown = (async () => {
    throw new TypeError("network");
  }) as typeof fetch;
  await assert.rejects(book(thrown).lookup(KEY, NOW), CodeCheckUnavailableError);
});

test("no products configured: Gumroad is never called", async () => {
  const { calls, fetchFn } = gumroad(() => sale());
  const codes = new GumroadCodeBook({ fetch: fetchFn, products: new Map(), now: () => NOW.getTime(), timeoutMs: 1000 });
  assert.equal(await codes.lookup(KEY, NOW), undefined);
  assert.equal(calls.length, 0);
});
