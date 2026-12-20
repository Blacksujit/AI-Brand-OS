import assert from "node:assert/strict";
import { test } from "node:test";
import { looksSignedIn } from "@/lib/auth/sessionHint";

test("a Supabase session cookie, whole or chunked, reads as signed in", () => {
  assert.equal(looksSignedIn("sb-lcendgcvqwgklhkbnxkx-auth-token=base64-abc"), true);
  assert.equal(looksSignedIn("ps_invite=x; sb-lcendgcvqwgklhkbnxkx-auth-token.0=base64-abc; theme=paper"), true);
});

test("no cookie, other cookies, an empty session cookie or only the PKCE verifier read as signed out", () => {
  assert.equal(looksSignedIn(""), false);
  assert.equal(looksSignedIn("ps_invite=x; theme=paper"), false);
  assert.equal(looksSignedIn("sb-lcendgcvqwgklhkbnxkx-auth-token="), false);
  assert.equal(looksSignedIn("sb-lcendgcvqwgklhkbnxkx-auth-token-code-verifier=abc"), false);
  assert.equal(looksSignedIn("my-sb-x-auth-token=abc"), false);
});
