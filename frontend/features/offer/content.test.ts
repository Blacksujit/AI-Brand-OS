import assert from "node:assert/strict";
import { test } from "node:test";
import { foundingSeat, isPayableItemId, payableItems, proPlan } from "@/features/offer/content";

test("Pro is one 30-day payment of Rs 149 and the founding seat is Rs 999", () => {
  assert.equal(payableItems["pro-month"].amountInr, 149);
  assert.match(payableItems["pro-month"].covers, /30 days/);
  assert.equal(proPlan.price.item, "pro-month");
  assert.equal(foundingSeat.priceInr, 999);
  assert.match(payableItems[foundingSeat.item].covers, /12 months/);
});

test("the old yearly item is gone and the done-for-you pay page still exists", () => {
  assert.equal(isPayableItemId("pro-year"), false);
  assert.equal(isPayableItemId("done-for-you"), true);
});
