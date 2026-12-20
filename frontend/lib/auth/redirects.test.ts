import assert from "node:assert/strict";
import { test } from "node:test";
import { afterSignInUrl } from "@/lib/auth/redirects";

test("the after-sign-in address carries its own query, so the host cannot copy ?code= onto it", () => {
  const url = afterSignInUrl("https://staging--plainspoke.netlify.app");
  assert.equal(url.origin, "https://staging--plainspoke.netlify.app");
  assert.equal(url.pathname, "/account");
  assert.notEqual(url.search, "");
  assert.equal(url.searchParams.has("code"), false);
});
