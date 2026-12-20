import assert from "node:assert/strict";
import { test } from "node:test";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { payableItems } from "@/features/offer/content";

test("the limit headline reads as a sentence", () => {
  assert.equal(STEP_COPY.limit.title, "Those were your free posts");
});

// One paywall everywhere (spec 035 S2): it names the price, taken from the offer so the two can't drift.
test("the paywall price line uses the Pro month price", () => {
  const line = REDPEN_COPY.paywallPrice(payableItems["pro-month"].amountInr);
  assert.match(line, /₹149/);
  assert.match(line, /30 days/);
  assert.equal(REDPEN_COPY.paywallLink, "Get Pro");
});

// The server flags numbers and names in one list (lib/fix/grounded.ts), so the note must fit both.
test("an untraced number is called a number", () => {
  assert.match(STEP_COPY.post.untracedBody("40%"), /this number/);
});

test("an untraced name is not called a number", () => {
  const body = STEP_COPY.post.untracedBody("Apex Corp");
  assert.doesNotMatch(body, /number/);
  assert.match(body, /this name/);
});
