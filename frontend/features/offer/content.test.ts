import assert from "node:assert/strict";
import { test } from "node:test";
import { foundingSeat, isPayableItemId, isSoldOut, PAY_NOTICE, payableItems, proPlan, seatsLeft, seatsLine } from "@/features/offer/content";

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

test("seats left is total minus taken and never below zero", () => {
  assert.equal(seatsLeft(10, 0), 10);
  assert.equal(seatsLeft(10, 4), 6);
  assert.equal(seatsLeft(10, 12), 0);
});

test("only the founding seat can sell out, and only at zero", () => {
  assert.equal(isSoldOut("founding-pro", 0), true);
  assert.equal(isSoldOut("founding-pro", 1), false);
  assert.equal(isSoldOut("pro-month", 0), false);
  assert.equal(isSoldOut("done-for-you", 0), false);
});

test("the seat line says the plain number, or that seats are gone", () => {
  assert.equal(seatsLine(7, 10), "7 of 10 seats left.");
  assert.equal(seatsLine(0, 10), "All founding seats are taken.");
});

test("the pay notice tells buyers to try first and that payments are non-refundable", () => {
  assert.match(PAY_NOTICE, /^Try it on your own draft first\./);
  assert.match(PAY_NOTICE, /non-refundable/);
});
