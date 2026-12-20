import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAccessCodes } from "@/lib/studio/quota";
import { inviteToken } from "@/lib/invite/invite";
import { eligibleCodes, proofCookieValid, proofFor } from "@/lib/auth/eligibility";

const SECRET = "test-secret";
const NOW = new Date("2026-12-18T10:00:00Z");
const pro = parseAccessCodes("PROCODE1:200:2027-01-31,OLDCODE1:200:2026-12-01,NOEXPIRY:50");
const list = eligibleCodes(["INVITE-ONE"], pro, NOW);

test("invite codes and unexpired Pro codes can sign in; expired and unknown ones cannot", () => {
  assert.deepEqual([...list].sort(), ["INVITE-ONE", "NOEXPIRY", "PROCODE1"]);
});

test("a typed code gives a proof only when it is eligible, in any letter case", () => {
  assert.equal(proofFor("procode1", list, SECRET), inviteToken("PROCODE1", SECRET));
  assert.equal(proofFor(" invite-one ", list, SECRET), inviteToken("INVITE-ONE", SECRET));
  assert.equal(proofFor("OLDCODE1", list, SECRET), null);
  assert.equal(proofFor("nonsense", list, SECRET), null);
  assert.equal(proofFor("", list, SECRET), null);
});

test("without the server secret nobody gets a proof", () => {
  assert.equal(proofFor("PROCODE1", list, ""), null);
  assert.equal(proofCookieValid(inviteToken("PROCODE1", ""), list, ""), false);
});

test("the cookie is valid only while its code is still eligible", () => {
  const cookie = proofFor("PROCODE1", list, SECRET);
  assert.equal(proofCookieValid(cookie ?? undefined, list, SECRET), true);
  assert.equal(proofCookieValid(cookie ?? undefined, eligibleCodes([], parseAccessCodes("PROCODE1:200:2026-12-17"), NOW), SECRET), false);
  assert.equal(proofCookieValid(undefined, list, SECRET), false);
  assert.equal(proofCookieValid("a".repeat(64), list, SECRET), false);
});
