import assert from "node:assert/strict";
import { test } from "node:test";
import { payableItems } from "@/features/offer/content";
import { skipOptions } from "@/features/waitlist/skipTheLine";

test("each option shows the price its pay page charges", () => {
  for (const option of skipOptions()) {
    const digits = Number(option.price.replace(/[^\d]/g, ""));
    assert.equal(digits, payableItems[option.id].amountInr);
    assert.equal(option.href, `/pay/${option.id}`);
  }
});

test("only the Pro pass and the founding seat are offered", () => {
  assert.deepEqual(skipOptions().map((o) => o.id), ["pro-month", "founding-pro"]);
});

test("no option promises a seat count that is not maintained", () => {
  for (const option of skipOptions()) assert.doesNotMatch(option.detail, /\b\d+ (seats? )?left\b/i);
});
