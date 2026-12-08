// Run: node --test lib/payments/upi.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildUpiUri, isValidUpiId } from "./upi.ts";

const REQUEST = {
  payeeId: "seller.name@ibl",
  payeeName: "Plainspoke",
  amountInr: 499,
  note: "Plainspoke Pro monthly",
};

test("isValidUpiId accepts name@handle and rejects anything else", () => {
  assert.equal(isValidUpiId("seller.name@ibl"), true);
  assert.equal(isValidUpiId("9876543210@ybl"), true);
  assert.equal(isValidUpiId("a_b-c@okicici"), true);
  for (const bad of ["", "seller", "@ibl", "seller@", "seller@ibl@x", "sel ler@ibl", "seller@ib1", "x@ibl"]) {
    assert.equal(isValidUpiId(bad), false, bad);
  }
});

test("buildUpiUri writes the amount with two decimals, INR, and encodes every value", () => {
  assert.equal(
    buildUpiUri(REQUEST),
    "upi://pay?pa=seller.name@ibl&pn=Plainspoke&am=499.00&cu=INR&tn=Plainspoke%20Pro%20monthly",
  );
  assert.match(buildUpiUri({ ...REQUEST, amountInr: 4990, note: "A&B=C" }), /&am=4990\.00&cu=INR&tn=A%26B%3DC$/);
});

test("buildUpiUri refuses an invalid payee or amount instead of making an unpayable QR", () => {
  assert.throws(() => buildUpiUri({ ...REQUEST, payeeId: "not-an-id" }), /Invalid UPI ID/);
  for (const amountInr of [0, -1, 9.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => buildUpiUri({ ...REQUEST, amountInr }), /positive whole number/, String(amountInr));
  }
});

test("the payment page never links to the UPI URI, which UPI apps declined (spec 04 decision 9)", () => {
  const page = readFileSync(new URL("../../features/offer/components/UpiPayment.tsx", import.meta.url), "utf8");
  assert.match(page, /QRCode\.toString\(uri,/);
  assert.doesNotMatch(page, /href=\{uri\}|href=["'{`]+upi:/);
});
