/** Timeline for the red pen: pure numbers, so the order and timing are testable without a browser. */
export interface MarkBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PenStep {
  /** When the pen reaches the mark and starts drawing (ms from start). */
  at: number;
  duration: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export interface PenPlan {
  steps: PenStep[];
  /** When the stamp lands. */
  stampAt: number;
  /** When the last animation ends. */
  total: number;
}

export const PEN_TIMING = { start: 500, travel: 260, draw: 420, stampDelay: 120, stampDuration: 300, exit: 350 } as const;

export function planPen(boxes: readonly MarkBox[]): PenPlan {
  const { start, travel, draw, stampDelay, stampDuration, exit } = PEN_TIMING;
  const steps = boxes.map((box, i): PenStep => {
    const y = box.top + box.height * 0.6;
    return {
      at: start + i * (travel + draw),
      duration: draw,
      from: { x: box.left - 6, y },
      to: { x: box.left + box.width + 4, y },
    };
  });
  const lastStep = steps[steps.length - 1];
  const lastEnd = lastStep ? lastStep.at + draw : start;
  const stampAt = lastEnd + stampDelay;
  return { steps, stampAt, total: stampAt + stampDuration + exit };
}

export interface PenFrame {
  offset: number;
  x: number;
  y: number;
  opacity: number;
}

const OFFSCREEN = { dx: 70, dy: -60 };

/** Pen position over the whole timeline: slides in, follows each strike, slides out. */
export function penFrames(plan: PenPlan): PenFrame[] {
  const { steps, total } = plan;
  const first = steps[0];
  const last = steps[steps.length - 1];
  if (!first || !last) return [];
  const o = (t: number): number => Math.min(1, Math.max(0, t / total));
  const frames: PenFrame[] = [
    { offset: 0, x: first.from.x + OFFSCREEN.dx, y: first.from.y + OFFSCREEN.dy, opacity: 0 },
  ];
  for (const s of steps) {
    frames.push({ offset: o(s.at - PEN_TIMING.travel * 0.4), x: s.from.x, y: s.from.y, opacity: 1 });
    frames.push({ offset: o(s.at + s.duration), x: s.to.x, y: s.to.y, opacity: 1 });
  }
  frames.push({ offset: o(plan.stampAt), x: last.to.x + OFFSCREEN.dx, y: last.to.y + OFFSCREEN.dy, opacity: 0 });
  frames.push({ offset: 1, x: last.to.x + OFFSCREEN.dx, y: last.to.y + OFFSCREEN.dy, opacity: 0 });
  return frames;
}
