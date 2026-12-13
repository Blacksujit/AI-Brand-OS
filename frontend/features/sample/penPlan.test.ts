import assert from "node:assert/strict";
import { test } from "node:test";
import { PEN_TIMING, penFrames, planPen, type MarkBox } from "@/features/sample/penPlan";

const BOXES: MarkBox[] = [
  { left: 10, top: 20, width: 200, height: 22 },
  { left: 10, top: 70, width: 240, height: 22 },
  { left: 40, top: 120, width: 120, height: 22 },
  { left: 90, top: 170, width: 130, height: 22 },
];

test("the pen strikes the marks in order and never draws two at once", () => {
  const plan = planPen(BOXES);
  assert.equal(plan.steps.length, 4);
  for (let i = 1; i < plan.steps.length; i++) {
    assert.ok(plan.steps[i].at >= plan.steps[i - 1].at + plan.steps[i - 1].duration);
  }
});

test("each strike runs left to right across its own mark", () => {
  const plan = planPen(BOXES);
  plan.steps.forEach((s, i) => {
    assert.ok(s.from.x < BOXES[i].left + 1);
    assert.ok(s.to.x > BOXES[i].left + BOXES[i].width);
    assert.equal(s.from.y, s.to.y);
  });
});

test("the stamp lands after the last strike and the pen has left by the end", () => {
  const plan = planPen(BOXES);
  const last = plan.steps[plan.steps.length - 1];
  assert.ok(plan.stampAt >= last.at + last.duration);
  assert.ok(plan.total > plan.stampAt);
  const frames = penFrames(plan);
  assert.equal(frames[0].opacity, 0);
  assert.equal(frames[frames.length - 1].opacity, 0);
  assert.equal(frames[frames.length - 1].offset, 1);
});

test("keyframe offsets only ever go forward", () => {
  const frames = penFrames(planPen(BOXES));
  for (let i = 1; i < frames.length; i++) assert.ok(frames[i].offset >= frames[i - 1].offset);
});

test("the whole show stays short enough not to nag", () => {
  assert.ok(planPen(BOXES).total <= 4200, `${planPen(BOXES).total} ms`);
  assert.ok(PEN_TIMING.start <= 600);
});

test("no marks means no pen", () => {
  assert.deepEqual(penFrames(planPen([])), []);
});
