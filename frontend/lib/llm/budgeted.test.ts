import { test } from "node:test";
import assert from "node:assert/strict";
import { BudgetedLlm } from "./budgeted.ts";
import { DailyLimitError, type CompletionRequest, type LlmClient } from "./types.ts";

const REQUEST: CompletionRequest = { system: "s", user: "u", json: false };

function counting(): LlmClient & { calls: number } {
  return {
    calls: 0,
    async complete() {
      this.calls += 1;
      return "answer";
    },
  };
}

test("a call inside the budget reaches the model", async () => {
  const inner = counting();
  const llm = new BudgetedLlm(inner, { take: async () => true });
  assert.equal(await llm.complete(REQUEST), "answer");
  assert.equal(inner.calls, 1);
});

test("a refused budget throws the daily limit error and never calls the model", async () => {
  const inner = counting();
  const llm = new BudgetedLlm(inner, { take: async () => false });
  await assert.rejects(llm.complete(REQUEST), DailyLimitError);
  assert.equal(inner.calls, 0);
});

test("each call takes from the budget once", async () => {
  let taken = 0;
  const llm = new BudgetedLlm(counting(), { take: async () => ++taken <= 2 });
  await llm.complete(REQUEST);
  await llm.complete(REQUEST);
  await assert.rejects(llm.complete(REQUEST), DailyLimitError);
  assert.equal(taken, 3);
});
