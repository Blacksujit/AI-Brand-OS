// Run: node --import ./test/alias.mjs --test lib/quota/keys.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { QuotaKeys } from "./keys.ts";

const NOW = new Date("2026-12-10T10:00:00Z");
const keys = (over: Partial<ConstructorParameters<typeof QuotaKeys>[0]> = {}) =>
  new QuotaKeys({ namespace: "live", scope: "fix", secret: "s3cret", ...over });
const seconds = (iso: string) => Date.parse(iso) / 1000;

test("a key shows where it counts, never whose address or code it is", () => {
  const daily = keys().daily("203.0.113.9", NOW).id;
  const code = keys().code("MONTH-ABC", null).id;
  for (const id of [daily, code]) assert.match(id, /^live:fix:[0-9a-f]{64}$/);
  assert.notEqual(daily, code);
});

test("the namespace, scope, secret, visitor and UTC day each give another count", () => {
  const ids = [
    keys().daily("203.0.113.9", NOW),
    keys({ namespace: "preview" }).daily("203.0.113.9", NOW),
    keys({ scope: "roast" }).daily("203.0.113.9", NOW),
    keys({ secret: "other" }).daily("203.0.113.9", NOW),
    keys().daily("203.0.113.10", NOW),
    keys().daily("203.0.113.9", new Date("2026-12-11T00:00:00Z")),
  ].map((key) => key.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(keys().daily("203.0.113.9", new Date("2026-12-10T23:59:59Z")).id, ids[0]);
});

test("an address can't be mistaken for a code", () => {
  assert.notEqual(keys().daily("X", NOW).id, keys().code(`X:${NOW.toISOString().slice(0, 10)}`, null).id);
});

test("a code has one count in any letter case, whatever its dates", () => {
  assert.equal(keys().code("month-abc", null).id, keys().code("MONTH-ABC", "2027-01-10").id);
});

test("daily counts go after 2 days, code counts 7 days after the last day, undated codes never", () => {
  assert.equal(keys().daily("203.0.113.9", NOW).expiresAt, seconds("2026-12-12T10:00:00Z"));
  assert.equal(keys().code("MONTH-ABC", "2027-01-10").expiresAt, seconds("2027-01-18T00:00:00Z"));
  assert.equal(keys().code("MONTH-ABC", null).expiresAt, null);
});

test("lifetime key is kept forever, hashed, and differs per subject", () => {
  const keys = new QuotaKeys({ namespace: "live", scope: "fix", secret: "s" });
  const a = keys.lifetime("user:a");
  assert.equal(a.expiresAt, null);
  assert.ok(a.id.startsWith("live:fix:"));
  assert.ok(!a.id.includes("user:a"));
  assert.notEqual(a.id, keys.lifetime("user:b").id);
  assert.notEqual(a.id, keys.daily("user:a", new Date("2026-12-20T00:00:00Z")).id);
});
