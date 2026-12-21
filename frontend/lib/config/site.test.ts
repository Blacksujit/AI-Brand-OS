import assert from "node:assert/strict";
import { test } from "node:test";
import { gumroadUrl } from "@/lib/config/site";

test("the Gumroad buy link is kept only when it is https on gumroad.com", () => {
  assert.equal(gumroadUrl(" https://nirmalsujit.gumroad.com/l/plainspoke-pro \n"), "https://nirmalsujit.gumroad.com/l/plainspoke-pro");
  assert.equal(gumroadUrl("https://gumroad.com/l/x"), "https://gumroad.com/l/x");
  for (const bad of [undefined, "", "   ", "http://nirmalsujit.gumroad.com/l/x", "https://gumroad.com.evil.test/l/x", "https://evilgumroad.com/l/x", "javascript:alert(1)", "not a url"]) {
    assert.equal(gumroadUrl(bad), null, String(bad));
  }
});
