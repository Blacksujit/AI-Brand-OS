import assert from "node:assert/strict";
import { test } from "node:test";
import { briefView } from "@/features/brief/briefAccess";

// Spec 035 S2: /brief never shows the live form without Pro. The server still checks the code on every write.
test("nothing shows until the saved code has been read, so Pro users never see the lock flash", () => {
  assert.equal(briefView(false, ""), "loading");
  assert.equal(briefView(false, "PRO-CODE"), "loading");
});

test("no saved code shows the locked preview", () => {
  assert.equal(briefView(true, ""), "locked");
  assert.equal(briefView(true, "   "), "locked");
});

test("a saved code shows the live form", () => {
  assert.equal(briefView(true, "PRO-CODE"), "live");
});
