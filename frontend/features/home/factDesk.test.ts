import assert from "node:assert/strict";
import { test } from "node:test";
import { emptySlots, fitHand, fitSlots, nextHand, parseSlots, putOn, startingText, takeOff } from "@/features/home/factDesk";
import type { Fact } from "@/lib/vault/vault";

const fact = (id: string, text: string): Fact => ({ id, text, question: "What changed?", givenAt: "2026-12-20T10:00:00Z" });

test("desk: a sheet never has more places than there are facts", () => {
  assert.equal(emptySlots(0).length, 0);
  assert.equal(emptySlots(2).length, 2);
  assert.equal(emptySlots(40).length, 3);
});

test("desk: a fact takes the first free place, and only one", () => {
  const one = putOn(emptySlots(5), "a");
  assert.deepEqual(one, ["a", null, null]);
  assert.deepEqual(putOn(one!, "a"), ["a", null, null]);
  assert.deepEqual(putOn(takeOff(["a", "b", null], "a"), "c"), ["c", "b", null]);
});

test("desk: a full sheet refuses a fourth fact", () => {
  assert.equal(putOn(["a", "b", "c"], "d"), null);
  assert.deepEqual(putOn(["a", "b", "c"], "b"), ["a", "b", "c"]);
});

test("desk: dealing again reaches every fact and keeps the picked cards where they were", () => {
  const ids = Array.from({ length: 10 }, (_, i) => `f${i}`);
  const slots = ["f1", null, null];
  let hand = ids.slice(0, 6);
  const seen = new Set(hand);
  for (let i = 0; i < 3; i++) {
    hand = nextHand(ids, hand, slots);
    assert.equal(hand[1], "f1");
    assert.equal(new Set(hand).size, 6);
    for (const id of hand) seen.add(id);
  }
  assert.equal(seen.size, 10);
});

test("desk: dealing with every card picked or none waiting changes nothing", () => {
  assert.deepEqual(nextHand(["a", "b"], ["a", "b"], ["a", "b"]), ["a", "b"]);
});

test("desk: facts that arrive while Write is open get places and cards", () => {
  assert.deepEqual(fitSlots([], ["a", "b", "c", "d"]), [null, null, null]);
  assert.deepEqual(fitSlots(["a"], ["b", "a"]), ["a", null]);
  assert.deepEqual(fitHand(["a", "b"], ["n", "a", "b"], []), ["a", "b", "n"]);
});

test("desk: a fact removed elsewhere leaves the sheet and the cards, and the other picks stay", () => {
  assert.deepEqual(fitSlots(["a", "b", "c"], ["a", "c", "d"]), ["a", null, "c"]);
  assert.deepEqual(fitSlots(["a", "b", "c"], ["b", "c"]), ["c", "b"]);
  assert.deepEqual(fitHand(["a", "b", "c"], ["a", "c"], []), ["a", "c"]);
});

test("desk: a picked fact always has a card, and picking or taking off moves no card", () => {
  const ids = Array.from({ length: 10 }, (_, i) => `f${i}`);
  const hand = fitHand(ids.slice(0, 6), ids, ["f8", null, null]);
  assert.deepEqual(hand, ["f0", "f1", "f2", "f3", "f4", "f8"]);
  assert.deepEqual(fitHand(hand, ids, [null, null, null]), hand);
  const grown = fitHand(["f5", "f6"], ids, [null, null, null]);
  for (const id of grown) assert.deepEqual(fitHand(["f5", "f6"], ids, [id, null, null]), grown);
});

test("desk: kept picks come back; damaged ones don't", () => {
  assert.deepEqual(parseSlots(["a", null, "b"]), ["a", null, "b"]);
  assert.deepEqual(parseSlots(["a", "a", 3, "d"]), ["a", null, null]);
  for (const bad of [null, "a", { a: 1 }]) assert.deepEqual(parseSlots(bad), []);
});

test("starting text: typed lines first, then the facts in sheet order", () => {
  const facts = [fact("a", "Closed in 4 days, not 9."), fact("b", "Priya wrote it on a Friday.")];
  assert.equal(startingText("  Month end.  ", facts, ["b", null, "a"]), "Month end.\n\nPriya wrote it on a Friday.\nClosed in 4 days, not 9.");
  assert.equal(startingText("", facts, ["a", null]), "Closed in 4 days, not 9.");
  assert.equal(startingText("Month end.", facts, [null, "gone"]), "Month end.");
  assert.equal(startingText(" ", facts, []), "");
});
