// Run: node --import ./test/alias.mjs --test lib/sources/takeOut.test.ts
// "Take it out" on a number or name we can't trace (spec 007 US2.4, plan ADR-006).
import { test } from "node:test";
import assert from "node:assert/strict";
import { takeOut } from "./takeOut.ts";

const POST = [
  "A furniture store hired me to redesign their checkout.",
  "On a phone, it took 9 seconds to load.",
  "We removed 3 of them. Checkout now loads in about 2 seconds, and sales went up 12%.",
  "We never touched the design.",
].join("\n");

test("removes only the sentence holding the number, keeping the lines around it", () => {
  assert.equal(
    takeOut(POST, "12%"),
    [
      "A furniture store hired me to redesign their checkout.",
      "On a phone, it took 9 seconds to load.",
      "We removed 3 of them.",
      "We never touched the design.",
    ].join("\n"),
  );
});

test("a number in two sentences takes out both", () => {
  assert.equal(takeOut("It was 40 teams. Then 40 more. Done.", "40"), "Done.");
});

test("matches the number as written elsewhere (commas, a trailing %), not inside another number", () => {
  assert.equal(takeOut("We hit 1,200 users. Then 12 more.", "1200"), "Then 12 more.");
  assert.equal(takeOut("Up 12. Down 120.", "12"), "Down 120.");
});

test("a name is matched as a whole word", () => {
  assert.equal(takeOut("I met Priya. Then Priyanka called.", "Priya"), "Then Priyanka called.");
});

test("nothing found leaves the text exactly as it was", () => {
  assert.equal(takeOut(POST, "77"), POST);
  assert.equal(takeOut(POST, ""), POST);
  assert.equal(takeOut(POST, "   "), POST);
});

test("first and last sentences go without leaving a stray space or line", () => {
  assert.equal(takeOut("Sales rose 12%. We shipped.", "12%"), "We shipped.");
  assert.equal(takeOut("We shipped. Sales rose 12%.", "12%"), "We shipped.");
  assert.equal(takeOut("We shipped.\n\nSales rose 12%.", "12%"), "We shipped.");
  assert.equal(takeOut("Sales rose 12%.", "12%"), "");
});

test("paragraph breaks between the remaining sentences are kept", () => {
  assert.equal(takeOut("One.\n\nSales rose 12%.\n\nThree.", "12%"), "One.\n\nThree.");
});

test("a name with regex characters is matched literally", () => {
  assert.equal(takeOut("We used C++ here. Fine.", "C++"), "Fine.");
});

test("a title is not a sentence end: the whole sentence goes, not the half after \"Mr.\"", () => {
  assert.equal(takeOut("We built the form for Mr. Zed. Signups improved.", "Zed"), "Signups improved.");
});

test("taking out a numbered point takes its number too", () => {
  assert.equal(takeOut("1. Billing moved.\n2. Sales rose 12%.\n3. Support trained.", "12%"), "1. Billing moved.\n3. Support trained.");
});
