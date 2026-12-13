import assert from "node:assert/strict";
import { test } from "node:test";
import { hasValidInvite, inviteToken, matchCode, parseInviteCodes } from "@/lib/invite/invite";

const SECRET = "s3cret";

test("codes are trimmed, upper-cased, and short ones dropped", () => {
  assert.deepEqual(parseInviteCodes(" ana-01 , BOB-22,x1,, "), ["ANA-01", "BOB-22"]);
  assert.deepEqual(parseInviteCodes(undefined), []);
});

test("the token is not the code and depends on the secret", () => {
  const token = inviteToken("ANA-01", SECRET);
  assert.ok(!token.toUpperCase().includes("ANA-01"));
  assert.notEqual(token, inviteToken("ANA-01", "other"));
  assert.equal(token, inviteToken(" ana-01 ", SECRET));
});

test("a typed code matches case-insensitively; a wrong one does not", () => {
  assert.equal(matchCode("ana-01", ["ANA-01", "BOB-22"], SECRET), "ANA-01");
  assert.equal(matchCode("ANA-02", ["ANA-01", "BOB-22"], SECRET), null);
  assert.equal(matchCode("ANA-01", [], SECRET), null);
});

test("a cookie works only while its code is still configured", () => {
  const cookie = inviteToken("ANA-01", SECRET);
  assert.equal(hasValidInvite(cookie, ["ANA-01"], SECRET), true);
  assert.equal(hasValidInvite(cookie, ["BOB-22"], SECRET), false);
  assert.equal(hasValidInvite(cookie, ["ANA-01"], "rotated"), false);
  assert.equal(hasValidInvite(undefined, ["ANA-01"], SECRET), false);
  assert.equal(hasValidInvite("junk", ["ANA-01"], SECRET), false);
  assert.equal(hasValidInvite(cookie, ["ANA-01"], ""), false);
});
