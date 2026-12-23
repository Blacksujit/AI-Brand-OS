import assert from "node:assert/strict";
import { test } from "node:test";
import { emptySlots, nextHand, putOn, startingText, takeOff } from "@/features/home/factDesk";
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

test("starting text: typed lines first, then the facts in sheet order", () => {
  const facts = [fact("a", "Closed in 4 days, not 9."), fact("b", "Priya wrote it on a Friday.")];
  assert.equal(startingText("  Month end.  ", facts, ["b", null, "a"]), "Month end.\n\nPriya wrote it on a Friday.\nClosed in 4 days, not 9.");
  assert.equal(startingText("", facts, ["a", null]), "Closed in 4 days, not 9.");
  assert.equal(startingText("Month end.", facts, [null, "gone"]), "Month end.");
  assert.equal(startingText(" ", facts, []), "");
});
