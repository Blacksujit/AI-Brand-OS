import { threadMiddle, threadPath, type Point, type ThreadShape } from "@/lib/sources/threads";

interface Mover {
  at: Point;
  speed: Point;
}

/** Below this, in px and px per second, nobody sees it move. */
const STILL = 0.3;

function pull(mover: Mover, to: Point, stiffness: number, drag: number, dt: number): void {
  for (const axis of ["x", "y"] as const) {
    mover.speed[axis] += (stiffness * (to[axis] - mover.at[axis]) - drag * mover.speed[axis]) * dt;
    mover.at[axis] += mover.speed[axis] * dt;
  }
}

const isAt = ({ at, speed }: Mover, to: Point): boolean =>
  Math.hypot(at.x - to.x, at.y - to.y) < STILL && Math.hypot(speed.x, speed.y) < STILL;

/**
 * One red thread that starts at a line's dot. Its free end is held by the bird, then tied to a card; its middle hangs on
 * a spring, so it lags behind and swings. At rest it is exactly `threadPath`, so the page's own thread can take over.
 */
export class SwayingThread {
  private readonly from: Point;
  private readonly to: Point;
  private readonly shape: ThreadShape;
  private readonly end: Mover;
  private readonly middle: Mover;
  private held = true;

  constructor(from: Point, to: Point, shape: ThreadShape) {
    this.from = from;
    this.to = to;
    this.shape = shape;
    this.end = { at: { ...from }, speed: { x: 0, y: 0 } };
    this.middle = { at: { ...from }, speed: { x: 0, y: 0 } };
  }

  /** The bird has the free end here. */
  hold(at: Point): void {
    this.end.at = { ...at };
  }

  /** Ties the free end to its card. */
  tie(): void {
    this.held = false;
    this.end.speed = { x: 0, y: 0 };
  }

  step(dt: number): void {
    if (!this.held) pull(this.end, this.to, 420, 36, dt);
    pull(this.middle, threadMiddle(this.from, this.end.at, this.shape), 130, 9, dt);
  }

  resting(): boolean {
    return !this.held && isAt(this.end, this.to) && isAt(this.middle, threadMiddle(this.from, this.to, this.shape));
  }

  path(): string {
    const { at } = this.end;
    const rest = threadMiddle(this.from, at, this.shape);
    return threadPath(this.from, at, this.shape, { x: this.middle.at.x - rest.x, y: this.middle.at.y - rest.y });
  }
}
