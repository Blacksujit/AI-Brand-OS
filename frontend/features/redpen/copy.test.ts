import assert from "node:assert/strict";
import { test } from "node:test";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { payableItems } from "@/features/offer/content";

test("the limit headline reads as a sentence", () => {
  assert.equal(STEP_COPY.limit.title, "Those were your free posts.");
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

// The free posts are per account, ever (spec 035 D1): "today" promised more tomorrow (spec 038).
test("the free count never promises more tomorrow", () => {
  assert.equal(REDPEN_COPY.remaining(2, false), "2 free posts left. They don't expire.");
  assert.equal(REDPEN_COPY.remaining(1, false), "1 free post left. It doesn't expire.");
  assert.equal(REDPEN_COPY.remaining(0, false), "That was your last free post.");
  assert.equal(REDPEN_COPY.remaining(199, true), "199 posts left on your code.");
  assert.equal(REDPEN_COPY.remaining(1, true), "1 post left on your code.");
});

test("the standard-questions note says nothing about AI", () => {
  assert.doesNotMatch(REDPEN_COPY.fallbackNote, /\bAI\b|model|resting/i);
});

test("the count on the way back from Google reads as a sentence", () => {
  assert.equal(STEP_COPY.back.left(3), "3 free posts left");
  assert.equal(STEP_COPY.back.left(1), "1 free post left");
  assert.equal(STEP_COPY.back.uses(3, 3), "This one uses the first.");
  assert.equal(STEP_COPY.back.uses(2, 3), "This one uses one.");
  assert.equal(STEP_COPY.back.uses(1, 3), "This one uses the last.");
});

test("the reason Post is off counts what is left to fix", () => {
  assert.match(STEP_COPY.post.held(1), /1 to fix/);
  assert.match(STEP_COPY.post.held(3), /3 to fix/);
});
