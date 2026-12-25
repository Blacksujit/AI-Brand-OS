// Run: node --import ./test/alias.mjs --test lib/quota/guard.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { QuotaKeys } from "@/lib/quota/keys";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard, type QuotaStore } from "@/lib/quota/guard";

const DAY = new Date("2026-12-05T10:00:00Z");
const KEYS = new QuotaKeys({ namespace: "test", scope: "fix", secret: "secret" });

function guard(codes = "", store: QuotaStore = new MemoryQuotaStore()) {
  return new QuotaGuard(store, { freeDailyLimit: 2, accessCodes: parseAccessCodes(codes) }, KEYS);
}

test("free quota allows the daily limit then blocks", async () => {
  const g = guard();
  for (const expectedLeft of [1, 0]) {
    const r = await g.reserve("1.1.1.1", undefined, DAY);
    assert.deepEqual([r.allowed, r.remaining], [true, expectedLeft]);
  }
  const refused = await g.reserve("1.1.1.1", undefined, DAY);
  assert.deepEqual([refused.allowed, refused.remaining], [false, 0]);
});

test("free quota resets the next day and is per IP", async () => {
  const g = guard();
  await g.reserve("1.1.1.1", undefined, DAY);
  await g.reserve("1.1.1.1", undefined, DAY);
  assert.equal((await g.reserve("2.2.2.2", undefined, DAY)).allowed, true);
  assert.equal((await g.reserve("1.1.1.1", undefined, new Date("2026-12-06T10:00:00Z"))).allowed, true);
});

test("access code uses its own limit, case-insensitive", async () => {
  const g = guard("STARTER-ABC:20, bad, x:0");
  assert.ok(g.isKnownCode("starter-abc"));
  assert.equal(g.isKnownCode("x"), false);
  assert.equal((await g.reserve("1.1.1.1", "starter-abc", DAY)).remaining, 19);
  assert.equal((await g.reserve("2.2.2.2", "STARTER-ABC", DAY)).remaining, 18);
});

test("10 at once with 1 left: exactly 1 is allowed", async () => {
  const g = guard("ONE:1");
  const all = await Promise.all(Array.from({ length: 10 }, () => g.reserve("1.1.1.1", "ONE", DAY)));
  assert.equal(all.filter((r) => r.allowed).length, 1);
});

test("a refusal leaves the count as it was", async () => {
  const store = new MemoryQuotaStore();
  const g = guard("", store);
  for (let i = 0; i < 6; i++) await g.reserve("1.1.1.1", undefined, DAY);
  assert.equal((await store.add(KEYS.daily("1.1.1.1", DAY))).count, 3);
});

test("a failed generation is given back, once", async () => {
  const g = guard();
  await g.reserve("1.1.1.1", undefined, DAY);
  const failed = await g.reserve("1.1.1.1", undefined, DAY);
  await Promise.all([failed.release(), failed.release()]);
  await failed.release();
  assert.equal((await g.reserve("1.1.1.1", undefined, DAY)).remaining, 0);
  const refused = await g.reserve("1.1.1.1", undefined, DAY);
  await refused.release();
  assert.equal((await g.reserve("1.1.1.1", undefined, DAY)).allowed, false);
});

test("subscription codes work through their last day, then report expired", async () => {
  const g = guard("PRO-JAN:200:2026-12-31, PACK:20");
  const lastDay = new Date("2026-12-31T23:59:00Z");
  const after = new Date("2027-01-01T00:00:00Z");
  assert.equal(g.codeStatus("pro-jan", lastDay), "valid");
  assert.equal((await g.reserve("1.1.1.1", "pro-jan", lastDay)).remaining, 199);
  assert.equal(g.codeStatus("pro-jan", after), "expired");
  assert.equal(g.isKnownCode("pro-jan", after), false);
  // An expired code falls back to the free daily limit rather than its own.
  assert.equal((await g.reserve("1.1.1.1", "pro-jan", after)).remaining, 1);
  assert.equal(g.codeStatus("pack", after), "valid");
  assert.equal(g.codeStatus("nope", after), "unknown");
});

test("parseAccessCodes skips malformed dates and extra fields", () => {
  const codes = parseAccessCodes("A:5:2026-13-45,B:5:tomorrow,C:5:2026-12-31:x,D:5:2026-12-31");
  assert.deepEqual([...codes.keys()], ["D"]);
  assert.deepEqual(codes.get("D"), { limit: 5, expiresOn: "2026-12-31" });
});

test("lifetime policy: the free count never resets and is per subject", async () => {
  const g = new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: 3, freePeriod: "lifetime", accessCodes: new Map() }, KEYS);
  for (const expectedLeft of [2, 1, 0]) {
    assert.equal((await g.reserve("user:a", undefined, DAY)).remaining, expectedLeft);
  }
  assert.equal((await g.reserve("user:a", undefined, DAY)).allowed, false);
  assert.equal((await g.reserve("user:a", undefined, new Date("2027-03-01T10:00:00Z"))).allowed, false);
  assert.equal((await g.reserve("user:b", undefined, DAY)).allowed, true);
});

test("remaining reads the count without taking a use, for free subjects and codes", async () => {
  const store = new MemoryQuotaStore();
  const g = new QuotaGuard(store, { freeDailyLimit: 3, freePeriod: "lifetime", accessCodes: parseAccessCodes("PRO-1:200:2026-12-31") }, KEYS);
  assert.deepEqual(await g.remaining("user:a", undefined, DAY), { remaining: 3, limit: 3 });
  await g.reserve("user:a", undefined, DAY);
  for (let i = 0; i < 3; i += 1) {
    assert.deepEqual(await g.remaining("user:a", undefined, DAY), { remaining: 2, limit: 3 });
  }
  await g.reserve("user:z", "pro-1", DAY);
  assert.deepEqual(await g.remaining("user:a", "PRO-1", DAY), { remaining: 199, limit: 200 });
});

test("remaining never goes below zero, and an expired code counts as no code", async () => {
  const g = new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: 1, freePeriod: "lifetime", accessCodes: parseAccessCodes("OLD:5:2026-01-01") }, KEYS);
  await g.reserve("user:a", undefined, DAY);
  await g.reserve("user:a", undefined, DAY);
  assert.deepEqual(await g.remaining("user:a", undefined, DAY), { remaining: 0, limit: 1 });
  assert.deepEqual(await g.remaining("user:a", "old", DAY), { remaining: 0, limit: 1 });
});

test("codes from a code book (Gumroad keys) are checked after the fixed codes and count with their own limit", async () => {
  const sold = new Map([["GUM-KEY", { limit: 3, expiresOn: "2026-12-31" }], ["OLD-KEY", { limit: 3, expiresOn: "2026-12-01" }]]);
  const lookups: string[] = [];
  const codeBook = {
    async lookup(code: string) {
      lookups.push(code);
      return sold.get(code.toUpperCase());
    },
  };
  const g = new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: 2, accessCodes: parseAccessCodes("FIXED:5"), codeBook }, KEYS);
  assert.equal(await g.checkCode("fixed", DAY), "valid");
  assert.deepEqual(lookups, [], "a fixed code never reaches the code book");
  assert.equal(await g.checkCode("gum-key", DAY), "valid");
  assert.equal(await g.checkCode("OLD-KEY", DAY), "expired");
  assert.equal(await g.checkCode("nope", DAY), "unknown");
  assert.equal(await g.checkCode(undefined, DAY), "unknown");
  assert.equal((await g.reserve("1.1.1.1", "gum-key", DAY)).remaining, 2);
  assert.equal((await g.reserve("2.2.2.2", "GUM-KEY", DAY)).remaining, 1, "counts per key, not per IP");
  // An expired or unknown key falls back to the free allowance, as fixed codes do.
  assert.equal((await g.reserve("3.3.3.3", "OLD-KEY", DAY)).remaining, 1);
});

test("a code book that cannot answer makes the check fail loudly, not free", async () => {
  const codeBook = {
    async lookup(): Promise<undefined> {
      throw new Error("gumroad down");
    },
  };
  const g = new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: 2, accessCodes: new Map(), codeBook }, KEYS);
  await assert.rejects(g.checkCode("ANY", DAY), /gumroad down/);
});
