// Run: node --import ./test/alias.mjs --test lib/fix/savedCode.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import type { FixRewriteRequest, FixRewriteResponse } from "./schema.ts";
import { rewriteWithSavedCode, type RewriteResult } from "./savedCode.ts";

const REQUEST: FixRewriteRequest = {
  post: "We shipped it.",
  answers: [{ id: "q1", quote: "shipped", ask: "What?", answer: "v2" }],
  accessCode: "PRO-OLD",
};
const OK: RewriteResult = { ok: true, data: { post: "We shipped v2." } as FixRewriteResponse };
const ended = (reason: "expired" | "unknown"): RewriteResult => ({
  ok: false,
  status: reason === "expired" ? 402 : 400,
  message: "refused",
  codeProblem: reason,
});

/** Answers in order and records what was sent. */
function server(...replies: RewriteResult[]) {
  const sent: FixRewriteRequest[] = [];
  const send = async (request: FixRewriteRequest): Promise<RewriteResult> => {
    sent.push(request);
    const reply = replies[sent.length - 1];
    assert.ok(reply, "one request too many");
    return reply;
  };
  return { sent, send };
}

for (const reason of ["expired", "unknown"] as const) {
  test(`a saved code that is ${reason} falls back to a free rewrite of the same post`, async () => {
    const { sent, send } = server(ended(reason), OK);
    assert.deepEqual(await rewriteWithSavedCode(send, REQUEST), { outcome: OK, codeProblem: reason });
    assert.deepEqual(sent, [REQUEST, { ...REQUEST, accessCode: undefined }]);
  });
}

test("with the free fixes used up too, the free refusal comes back along with why the code was dropped", async () => {
  const quota: RewriteResult = { ok: false, status: 402, message: "That's today's free fixes." };
  const { send } = server(ended("expired"), quota);
  assert.deepEqual(await rewriteWithSavedCode(send, REQUEST), { outcome: quota, codeProblem: "expired" });
});

test("a working code, a used-up code and an outage are sent once: only a dead code becomes a free fix", async () => {
  const usedUp: RewriteResult = { ok: false, status: 402, message: "You've used every fix on this code." };
  const outage: RewriteResult = { ok: false, status: 503, message: "offline" };
  for (const reply of [OK, usedUp, outage]) {
    const { sent, send } = server(reply);
    assert.deepEqual(await rewriteWithSavedCode(send, REQUEST), { outcome: reply, codeProblem: null });
    assert.equal(sent.length, 1);
  }
});
