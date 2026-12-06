// Run: node --test lib/vault/vault.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyVault, factKey, parseVault, VAULT_LIMITS, type Fact } from "./vault.ts";

const FACT: Fact = {
  id: "a1",
  text: "Cut onboarding from 14 days to 4",
  question: "What changed for them?",
  givenAt: "2026-12-01T09:00:00.000Z",
};

test("parseVault keeps a valid vault and drops unknown fields", () => {
  const parsed = parseVault({ version: 1, facts: [{ ...FACT, extra: "x" }], other: true });
  assert.deepEqual(parsed, { version: 1, facts: [FACT] });
});

test("parseVault accepts an empty vault", () => {
  assert.deepEqual(parseVault(emptyVault()), { version: 1, facts: [] });
});

test("parseVault rejects damaged data, unknown versions and invalid facts", () => {
  for (const raw of [
    null,
    "text",
    42,
    { version: 2, facts: [] },
    { version: 1, facts: "no" },
    { version: 1, facts: [{ ...FACT, text: "" }] },
    { version: 1, facts: [{ ...FACT, text: "x".repeat(VAULT_LIMITS.textMax + 1) }] },
    { version: 1, facts: [{ ...FACT, question: "x".repeat(VAULT_LIMITS.questionMax + 1) }] },
    { version: 1, facts: [{ ...FACT, givenAt: "not a date" }] },
    { version: 1, facts: [{ ...FACT, id: "" }] },
  ]) {
    assert.equal(parseVault(raw), null, JSON.stringify(raw)?.slice(0, 60));
  }
});

test("factKey ignores case and spacing but not the question", () => {
  const same = { text: "  cut ONBOARDING  from 14 days to 4 ", question: "what changed for   them?" };
  assert.equal(factKey(same), factKey(FACT));
  assert.notEqual(factKey({ ...FACT, question: "Who was it for?" }), factKey(FACT));
});
