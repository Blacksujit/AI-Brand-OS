// Run: node --import ./test/alias.mjs --test lib/quota/modelBudget.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { QuotaKeys } from "./keys.ts";
import { ModelBudget } from "./modelBudget.ts";
import { MemoryQuotaStore } from "../studio/quota.ts";

const KEYS = new QuotaKeys({ namespace: "test", scope: "model", secret: "s" });
const DAY = new Date("2026-12-20T10:00:00Z");

test("allows calls up to the daily cap, then refuses without counting past it", async () => {
  const store = new MemoryQuotaStore();
  const budget = new ModelBudget(store, KEYS, 2);
  assert.equal(await budget.take(DAY), true);
  assert.equal(await budget.take(DAY), true);
  assert.equal(await budget.take(DAY), false);
  assert.equal(await budget.take(DAY), false);
  // The refused takes were undone: the next add lands on 3, not 5.
  assert.equal((await store.add(KEYS.daily("all", DAY))).count, 3);
});

test("the cap starts again the next UTC day", async () => {
  const budget = new ModelBudget(new MemoryQuotaStore(), KEYS, 1);
  assert.equal(await budget.take(DAY), true);
  assert.equal(await budget.take(DAY), false);
  assert.equal(await budget.take(new Date("2026-12-21T00:00:01Z")), true);
});

test("ten calls at once with one left: exactly one gets through", async () => {
  const budget = new ModelBudget(new MemoryQuotaStore(), KEYS, 1);
  const results = await Promise.all(Array.from({ length: 10 }, () => budget.take(DAY)));
  assert.equal(results.filter(Boolean).length, 1);
});

test("a cap of 0 or less refuses everything (a typo must not mean unlimited)", async () => {
  assert.equal(await new ModelBudget(new MemoryQuotaStore(), KEYS, 0).take(DAY), false);
});
