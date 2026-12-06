// Run: node --test lib/vault/vault.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { FixAnswer } from "@/lib/fix/schema";
import {
  addFacts,
  emptyVault,
  factKey,
  factsFromAnswers,
  parseVault,
  VAULT_LIMITS,
  type Fact,
  type Vault,
} from "./vault.ts";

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

const NOW = "2026-12-06T10:00:00.000Z";

function idsFrom(prefix: string): () => string {
  let n = 0;
  return () => `${prefix}${++n}`;
}

function answer(id: string, ask: string, text: string): FixAnswer {
  return { id, quote: "we grew a lot", ask, answer: text };
}

const ANSWERS: FixAnswer[] = [
  answer("q1", "What changed for them?", "Cut onboarding from 14 days to 4"),
  answer("q2", "Who was it for?", "   "),
  answer("q3", "How many teams?", "  Three   teams in Pune "),
];

function vaultOf(facts: Fact[]): Vault {
  return { version: 1, facts };
}

test("factsFromAnswers keeps answered questions and skips empty ones (US1 #3)", () => {
  const facts = factsFromAnswers(ANSWERS, NOW, idsFrom("f"));
  assert.deepEqual(facts, [
    { id: "f1", text: "Cut onboarding from 14 days to 4", question: "What changed for them?", givenAt: NOW },
    { id: "f2", text: "Three   teams in Pune", question: "How many teams?", givenAt: NOW },
  ]);
});

test("addFacts adds new facts and reports the counts (research R7)", () => {
  const incoming = factsFromAnswers(ANSWERS, NOW, idsFrom("f"));
  const result = addFacts(emptyVault(), incoming, { limit: Infinity });
  assert.deepEqual(result, { vault: vaultOf(incoming), added: 2, duplicates: 0, notKept: 0 });
});

test("saving the same answers twice adds nothing the second time (US1 #4, FR-004)", () => {
  const first = addFacts(emptyVault(), factsFromAnswers(ANSWERS, NOW, idsFrom("a")), { limit: Infinity });
  const second = addFacts(first.vault, factsFromAnswers(ANSWERS, NOW, idsFrom("b")), { limit: Infinity });
  assert.deepEqual(second, { vault: first.vault, added: 0, duplicates: 2, notKept: 0 });
});

test("addFacts skips repeats inside one batch", () => {
  const repeat = { ...FACT, id: "a2", text: "  cut onboarding FROM 14 days to 4" };
  const result = addFacts(emptyVault(), [FACT, repeat], { limit: Infinity });
  assert.deepEqual(result, { vault: vaultOf([FACT]), added: 1, duplicates: 1, notKept: 0 });
});

test("addFacts adds in order up to the limit and counts the rest as not kept (FR-010)", () => {
  const existing = vaultOf([FACT]);
  const incoming: Fact[] = [
    { ...FACT, id: "n1", text: "One" },
    { ...FACT, id: "dup", text: FACT.text },
    { ...FACT, id: "n2", text: "Two" },
    { ...FACT, id: "n3", text: "Three" },
  ];
  const result = addFacts(existing, incoming, { limit: 2 });
  assert.deepEqual(result, {
    vault: vaultOf([FACT, incoming[0]]),
    added: 1,
    duplicates: 1,
    notKept: 2,
  });
});

test("addFacts with limit Infinity keeps everything", () => {
  const many: Fact[] = Array.from({ length: VAULT_LIMITS.freeFacts + 5 }, (_, i) => ({
    ...FACT,
    id: `m${i}`,
    text: `Fact number ${i}`,
  }));
  const result = addFacts(emptyVault(), many, { limit: Infinity });
  assert.equal(result.vault.facts.length, many.length);
  assert.equal(result.added, many.length);
  assert.equal(result.notKept, 0);
});

test("addFacts does not change the vault it is given", () => {
  const existing = vaultOf([FACT]);
  addFacts(existing, [{ ...FACT, id: "n1", text: "New" }], { limit: Infinity });
  assert.deepEqual(existing, vaultOf([FACT]));
});
