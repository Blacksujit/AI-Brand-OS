import assert from "node:assert/strict";
import { test } from "node:test";
import { AFTER_SIGN_OUT_PATH, afterSignInUrl } from "@/lib/auth/redirects";

test("signing out lands in the editor, which works without an account, not on the waitlist home page", () => {
  assert.equal(AFTER_SIGN_OUT_PATH, "/try");
});

test("the after-sign-in address carries its own query, so the host cannot copy ?code= onto it", () => {
  const url = afterSignInUrl("https://staging--plainspoke.netlify.app");
  assert.equal(url.origin, "https://staging--plainspoke.netlify.app");
  assert.equal(url.pathname, "/account");
  assert.notEqual(url.search, "");
  assert.equal(url.searchParams.has("code"), false);
});
