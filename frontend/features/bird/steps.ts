/** One thing the bird does. Steps run one after another. */
export interface Step {
  /** Moves on by `dt` seconds; true when it is done. */
  run(dt: number): boolean;
  /** Shows the finished result at once, whether or not the step had started. */
  skip(): void;
}

export class StepQueue {
  private steps: Step[] = [];

  load(steps: readonly Step[]): void {
    this.steps = [...steps];
  }

  add(steps: readonly Step[]): void {
    this.steps.push(...steps);
  }

  get done(): boolean {
    return this.steps.length === 0;
  }

  run(dt: number): void {
    if (this.steps[0]?.run(dt)) this.steps.shift();
  }

  finish(): void {
    const left = this.steps;
    this.steps = [];
    for (const step of left) step.skip();
  }
}

export function wait(seconds: number): Step {
  let left = seconds;
  return {
    run: (dt) => {
      left -= dt;
      return left <= 0;
    },
    skip: () => {},
  };
}

/** Something that happens at one moment. */
export function act(action: () => void): Step {
  return {
    run: () => {
      action();
      return true;
    },
    skip: action,
  };
}
