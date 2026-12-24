// Run: node --import ./test/alias.mjs --test features/bird/swayingThread.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { threadPath, threadShape } from "@/lib/sources/threads";
import { SwayingThread } from "./swayingThread.ts";

const TICK = 1 / 120;
const ENDS = {
  across: [{ x: 517, y: 46 }, { x: 664, y: 180 }],
  lane: [{ x: 330, y: 20 }, { x: 330, y: 620 }],
} as const;

const numbers = (path: string): number[] => (path.match(/-?[\d.]+/g) ?? []).map(Number);

for (const [name, [from, to]] of Object.entries(ENDS)) {
  test(`${name}: once tied it swings, then rests where the page draws its own thread`, () => {
    const thread = new SwayingThread(from, to, threadShape(from, to));
    thread.hold({ x: from.x + 40, y: from.y + 90 });
    for (let i = 0; i < 120; i++) thread.step(TICK);
    assert.equal(thread.resting(), false, "never rests while the bird has it");
    thread.tie();
    let ticks = 0;
    while (!thread.resting() && ticks < 120 * 5) {
      thread.step(TICK);
      ticks++;
      assert.ok(numbers(thread.path()).every(Number.isFinite));
    }
    assert.ok(ticks > 10 && ticks < 120 * 5, `rested after ${ticks} ticks`);
    const drawn = numbers(threadPath(from, to));
    numbers(thread.path()).forEach((value, i) => assert.ok(Math.abs(value - drawn[i]!) <= 0.5, `${value} is near ${drawn[i]}`));
  });
}
