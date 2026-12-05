// Run: node --test lib/studio/quota.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "./quota.ts";

const DAY = new Date("2026-12-05T10:00:00Z");

function guard(codes = "") {
  return new QuotaGuard(new MemoryQuotaStore(), { freeDailyLimit: 2, accessCodes: parseAccessCodes(codes) });
}

test("free quota allows the daily limit then blocks", async () => {
  const g = guard();
  for (const expectedLeft of [1, 0]) {
    const d = await g.check("1.1.1.1", undefined, DAY);
    assert.ok(d.allowed);
    assert.equal(await g.charge(d), expectedLeft);
  }
  assert.equal((await g.check("1.1.1.1", undefined, DAY)).allowed, false);
});

test("free quota resets the next day and is per IP", async () => {
  const g = guard();
  await g.charge(await g.check("1.1.1.1", undefined, DAY));
  await g.charge(await g.check("1.1.1.1", undefined, DAY));
  assert.equal((await g.check("2.2.2.2", undefined, DAY)).allowed, true);
  assert.equal((await g.check("1.1.1.1", undefined, new Date("2026-12-06T10:00:00Z"))).allowed, true);
});

test("access code uses its own limit, case-insensitive", async () => {
  const g = guard("STARTER-ABC:20, bad, x:0");
  assert.ok(g.isKnownCode("starter-abc"));
  assert.equal(g.isKnownCode("x"), false);
  const d = await g.check("1.1.1.1", "starter-abc", DAY);
  assert.equal(d.remaining, 20);
  assert.equal(await g.charge(d), 19);
});

test("failed generations are not charged", async () => {
  const g = guard();
  await g.check("1.1.1.1", undefined, DAY);
  assert.equal((await g.check("1.1.1.1", undefined, DAY)).remaining, 2);
});

test("subscription codes work through their last day, then report expired", async () => {
  const g = guard("PRO-JAN:200:2026-12-31, PACK:20");
  const lastDay = new Date("2026-12-31T23:59:00Z");
  const after = new Date("2027-01-01T00:00:00Z");
  assert.equal(g.codeStatus("pro-jan", lastDay), "valid");
  assert.equal((await g.check("1.1.1.1", "pro-jan", lastDay)).remaining, 200);
  assert.equal(g.codeStatus("pro-jan", after), "expired");
  assert.equal(g.isKnownCode("pro-jan", after), false);
  // An expired code falls back to the free daily limit rather than its own.
  assert.equal((await g.check("1.1.1.1", "pro-jan", after)).remaining, 2);
  assert.equal(g.codeStatus("pack", after), "valid");
  assert.equal(g.codeStatus("nope", after), "unknown");
});

test("parseAccessCodes skips malformed dates and extra fields", () => {
  const codes = parseAccessCodes("A:5:2026-13-45,B:5:tomorrow,C:5:2026-12-31:x,D:5:2026-12-31");
  assert.deepEqual([...codes.keys()], ["D"]);
  assert.deepEqual(codes.get("D"), { limit: 5, expiresOn: "2026-12-31" });
});
