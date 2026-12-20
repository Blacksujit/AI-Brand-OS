import assert from "node:assert/strict";
import { test } from "node:test";
import { BODY_MAX_BYTES, checkBody, decideWrite, parseKind, parsePersonId, userBlobsTable } from "@/lib/sync/blob";

test("only vault and voice are kinds", () => {
  assert.equal(parseKind("vault"), "vault");
  assert.equal(parseKind("voice"), "voice");
  for (const bad of ["drafts", "VAULT", "", null, undefined, 3, "vault,voice", "vault&select=*"]) assert.equal(parseKind(bad), null);
});

test("person ids are the storage-safe ones only", () => {
  assert.equal(parsePersonId("me"), "me");
  assert.equal(parsePersonId("p-3f2a9c1e-1111-4222-8333-444455556666"), "p-3f2a9c1e-1111-4222-8333-444455556666");
  for (const bad of ["../me", "Me", "a b", "a".repeat(65), "", "me&kind=eq.voice", "me\n", "p:me", null, 7]) assert.equal(parsePersonId(bad), null);
});

test("a body is an object under the size cap", () => {
  assert.deepEqual(checkBody({ facts: [] }), { ok: true, json: '{"facts":[]}' });
  for (const bad of [[], "text", 5, null, undefined]) assert.deepEqual(checkBody(bad), { ok: false, problem: "notObject" });
  const big = { text: "x".repeat(BODY_MAX_BYTES) };
  assert.deepEqual(checkBody(big), { ok: false, problem: "tooLarge" });
});

test("the size cap counts bytes, not characters", () => {
  const multibyte = { text: "\u20ac".repeat(Math.ceil(BODY_MAX_BYTES / 3)) };
  assert.deepEqual(checkBody(multibyte), { ok: false, problem: "tooLarge" });
});

test("no version means create; a positive whole version means update; anything else is invalid", () => {
  assert.equal(decideWrite(null), "create");
  assert.equal(decideWrite(1), "update");
  assert.equal(decideWrite(7), "update");
  for (const bad of [0, -1, 1.5, Number.NaN, "2", undefined]) assert.equal(decideWrite(bad as never), "invalid");
});

test("staging writes to its own table", () => {
  assert.equal(userBlobsTable("production"), "user_blobs");
  assert.equal(userBlobsTable("staging"), "user_blobs_staging");
});
