import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_EMAIL_LENGTH, MAX_NOTE_LENGTH, parseEmail, parseNote, parseRef } from "@/lib/waitlist/email";

test("an email is trimmed and lowercased", () => {
  assert.deepEqual(parseEmail("  Ana@Example.COM "), { ok: true, email: "ana@example.com" });
});

test("emails without one @, a domain dot, or with spaces or newlines are invalid", () => {
  for (const bad of ["", "ana", "ana@", "@x.com", "ana@x", "a b@x.com", "ana@x.com\nbcc:evil@x.com", "a@@x.com", 5, null]) {
    assert.deepEqual(parseEmail(bad), { ok: false, reason: "invalid" }, String(bad));
  }
});

test("an email over 254 characters is too long", () => {
  const long = `${"a".repeat(MAX_EMAIL_LENGTH)}@x.com`;
  assert.deepEqual(parseEmail(long), { ok: false, reason: "too-long" });
});

test("a note collapses whitespace, may be empty, and is refused when over the cap", () => {
  assert.deepEqual(parseNote("  I write\n about   pricing "), { ok: true, note: "I write about pricing" });
  assert.deepEqual(parseNote("   "), { ok: true, note: null });
  assert.deepEqual(parseNote(undefined), { ok: true, note: null });
  assert.deepEqual(parseNote("x".repeat(MAX_NOTE_LENGTH + 1)), { ok: false });
  assert.deepEqual(parseNote(42), { ok: false });
});

test("parseRef keeps a short lowercase tag and drops anything else", () => {
  assert.equal(parseRef(" LI-Post_1 "), "li-post_1");
  for (const bad of ["", "-x", "a b", "<b>", "x".repeat(33), 5, null, undefined]) assert.equal(parseRef(bad), null);
});
