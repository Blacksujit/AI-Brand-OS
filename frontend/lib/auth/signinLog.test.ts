import assert from "node:assert/strict";
import { test } from "node:test";
import { exchangeFailureLog, hasCodeVerifierCookie } from "@/lib/auth/signinLog";

test("a failed exchange logs the error code, status and whether the verifier cookie came back", () => {
  const line = exchangeFailureLog({ code: "flow_state_not_found", status: 404 }, false);
  assert.match(line, /code=flow_state_not_found/);
  assert.match(line, /status=404/);
  assert.match(line, /verifier=missing/);
  assert.match(exchangeFailureLog({ code: "bad_code_verifier", status: 400 }, true), /verifier=present/);
});

test("odd error fields are never copied into the log", () => {
  const line = exchangeFailureLog({ code: "x\nFAKE token=abc", status: "400; secret" }, true);
  assert.match(line, /code=unknown/);
  assert.match(line, /status=none/);
  assert.doesNotMatch(line, /abc|secret|\n/);
  assert.match(exchangeFailureLog({}, true), /code=unknown status=none/);
});

test("the verifier cookie is found by the name @supabase/ssr gives it", () => {
  assert.equal(hasCodeVerifierCookie(["ps_signin", "sb-abc-auth-token-code-verifier"]), true);
  assert.equal(hasCodeVerifierCookie(["ps_signin", "sb-abc-auth-token"]), false);
  assert.equal(hasCodeVerifierCookie([]), false);
});
