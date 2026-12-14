import assert from "node:assert/strict";
import { test } from "node:test";
import { STEP_COPY } from "@/features/redpen/copy";

// The server flags numbers and names in one list (lib/fix/grounded.ts), so the note must fit both.
test("an untraced number is called a number", () => {
  assert.match(STEP_COPY.post.untracedBody("40%"), /this number/);
});

test("an untraced name is not called a number", () => {
  const body = STEP_COPY.post.untracedBody("Apex Corp");
  assert.doesNotMatch(body, /number/);
  assert.match(body, /this name/);
});
