// Run: node --import ./test/alias.mjs --test features/bird/flight.test.ts
// The bird always gets where it is going, at any distance, and never by way of a broken number (spec 038 T14).
import { test } from "node:test";
import assert from "node:assert/strict";
import { BirdFlight, PEN_TIP } from "@/features/bird/flight";
import { pose, wing } from "@/features/bird/geometry";

const TICK = 1 / 120;

function settle(bird: BirdFlight, limit = 6): number {
  let seconds = 0;
  do {
    bird.step(TICK);
    seconds += TICK;
    for (const value of [bird.x, bird.y, bird.pitch, bird.open, bird.crest.x, bird.tail.x, bird.squash.x, bird.beak().x]) {
      assert.ok(Number.isFinite(value), `broken number after ${seconds.toFixed(2)}s`);
    }
  } while (bird.busy() && seconds < limit);
  return seconds;
}

test("it lands exactly on the spot, near or far, in any direction, within seconds", () => {
  for (const scale of [0.28, 0.42]) {
    for (const [x, y] of [[0, 0], [3, 0], [40, 10], [-300, 200], [900, -80], [-1200, 1500]] as const) {
      const bird = new BirdFlight(scale);
      bird.place({ x: 0, y: 0 });
      bird.flyTo({ x, y });
      const seconds = settle(bird);
      assert.deepEqual([bird.x, bird.y], [x, y]);
      assert.ok(seconds < 4.5, `${x},${y} took ${seconds.toFixed(1)}s`);
    }
  }
});

test("it comes in from outside the sheet already flying, and folds its wings after landing", () => {
  const bird = new BirdFlight(0.42);
  bird.place({ x: 1100, y: -150 }, true);
  assert.equal(bird.open, 1);
  bird.flyTo({ x: 800, y: 0 });
  settle(bird);
  for (let i = 0; i < 120; i++) bird.step(TICK);
  assert.ok(bird.open < 0.01);
  assert.ok(!bird.busy());
});

test("a new destination midway replaces the old one", () => {
  const bird = new BirdFlight(0.42);
  bird.place({ x: 0, y: 0 });
  bird.flyTo({ x: 900, y: 0 });
  for (let i = 0; i < 40; i++) bird.step(TICK);
  bird.flyTo({ x: 100, y: 300 });
  settle(bird);
  assert.deepEqual([bird.x, bird.y], [100, 300]);
});

test("while writing the pen tip is on the ink, and it stands up afterwards", () => {
  const bird = new BirdFlight(0.42);
  bird.place({ x: 0, y: 0 });
  bird.penAt(200, 90, 100);
  assert.equal(bird.x, 200 - PEN_TIP * 0.42);
  const tip = bird.beak();
  assert.ok(Math.hypot(tip.x - 200, tip.y - 90) < 6, `tip at ${tip.x.toFixed(1)}, ${tip.y.toFixed(1)}`);
  bird.penUp();
  settle(bird);
  assert.ok(bird.crouch < 0.07);
});

test("every posture and wing beat is a drawable path", () => {
  for (let phase = 0; phase < 7; phase += 0.1) {
    for (const side of ["near", "far"] as const) {
      for (const glide of [0, 1]) {
        const { outline, ribs } = wing({ phase, amp: 1.15, open: 1, glide }, side);
        assert.match(outline, /^M.* Z$/);
        assert.doesNotMatch(outline + ribs, /NaN|undefined|Infinity/);
      }
    }
  }
  for (const [crouch, drop, tuck] of [[0, 0, 0], [1, -12, 0], [0, 0, 1], [0.5, 4, 0.5]] as const) {
    const { legs, thigh } = pose(crouch, drop, tuck);
    assert.doesNotMatch(legs + thigh, /NaN|undefined|Infinity/);
  }
});
