import assert from "node:assert/strict";
import { test } from "node:test";
import { handleInvite, INVITE_COPY, type InviteDeps } from "@/lib/invite/handler";
import { inviteToken } from "@/lib/invite/invite";

function setup(overrides: Partial<InviteDeps> = {}) {
  const logs: string[] = [];
  const deps: InviteDeps = { codes: ["ANA-01"], secret: "s", allow: async () => true, log: (l) => void logs.push(l), ...overrides };
  return { deps, logs };
}
const body = (code: unknown) => JSON.stringify({ code });

test("a right code, in any case, returns the token for that code", async () => {
  const { deps } = setup();
  const result = await handleInvite(body(" ana-01 "), "ip", deps);
  assert.equal(result.status, 200);
  assert.equal("token" in result && result.token, inviteToken("ANA-01", "s"));
});

test("a wrong code is 401 and neither the response nor the logs echo it", async () => {
  const { deps, logs } = setup();
  const result = await handleInvite(body("ANA-02"), "ip", deps);
  assert.deepEqual(result, { status: 401, body: { error: "wrong", message: INVITE_COPY.wrong } });
  assert.ok(![JSON.stringify(result), ...logs].join(" ").includes("ANA-02"));
});

test("rate limited visitors get 429 before the code is checked", async () => {
  const { deps } = setup({ allow: async () => false });
  assert.equal((await handleInvite(body("ANA-01"), "ip", deps)).status, 429);
});

test("bad JSON, missing, non-string and huge codes are 400", async () => {
  const { deps } = setup();
  for (const raw of ["{", body(undefined), body(5), body(""), body("A".repeat(101)), "x".repeat(501)]) {
    assert.equal((await handleInvite(raw, "ip", deps)).status, 400);
  }
});

test("no codes or no secret keeps the gate closed with 503", async () => {
  assert.equal((await handleInvite(body("ANA-01"), "ip", setup({ codes: [] }).deps)).status, 503);
  assert.equal((await handleInvite(body("ANA-01"), "ip", setup({ secret: "" }).deps)).status, 503);
});
