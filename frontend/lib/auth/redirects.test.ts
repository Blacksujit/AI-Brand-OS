import assert from "node:assert/strict";
import { test } from "node:test";
import { AFTER_SIGN_OUT_PATH, afterSignInUrl, googleSignInHref, safeNextPath } from "@/lib/auth/redirects";

test("the Google sign-in link carries the return path only when there is one", () => {
  assert.equal(googleSignInHref("/try"), "/api/auth/google?next=%2Ftry");
  assert.equal(googleSignInHref(null), "/api/auth/google");
});

test("signing out lands in the editor, which works without an account, not on the waitlist home page", () => {
  assert.equal(AFTER_SIGN_OUT_PATH, "/try");
});

test("the after-sign-in address carries its own query, so the host cannot copy ?code= onto it", () => {
  const url = afterSignInUrl("https://staging--plainspoke.netlify.app");
  assert.equal(url.origin, "https://staging--plainspoke.netlify.app");
  assert.equal(url.pathname, "/home");
  assert.notEqual(url.search, "");
  assert.equal(url.searchParams.has("code"), false);
});

test("a return path from the allow-list brings the user back there, still with a query of our own", () => {
  const url = afterSignInUrl("https://plainspoke.sujit.top", safeNextPath("/try"));
  assert.equal(url.pathname, "/try");
  assert.equal(url.origin, "https://plainspoke.sujit.top");
  assert.equal(url.searchParams.get("signed_in"), "1");
});

test("sign-in from the open fact form comes back to the open form", () => {
  const url = afterSignInUrl("https://a.test", safeNextPath("/facts?add=1"));
  assert.equal(url.pathname, "/facts");
  assert.equal(url.searchParams.get("add"), "1");
  assert.equal(url.searchParams.get("signed_in"), "1");
});

test("anything off the allow-list is refused, so the return path is never an open redirect", () => {
  for (const bad of [undefined, "", "//evil.com", "https://evil.com/try", "/try/../account", "/try?x=1", "/TRY", "\\\\evil.com", "/login", "/facts?add=2", "/facts?add=1&x=1", "/write/"]) {
    assert.equal(safeNextPath(bad), null, String(bad));
  }
  assert.equal(safeNextPath("/brief"), "/brief");
  assert.equal(safeNextPath("/home"), "/home");
  assert.equal(safeNextPath("/account"), "/account");
  assert.equal(safeNextPath("/write"), "/write");
  assert.equal(safeNextPath("/facts"), "/facts");
  assert.equal(afterSignInUrl("https://a.test", null).pathname, "/home");
});
