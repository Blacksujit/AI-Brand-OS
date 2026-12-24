import Matter from "matter-js";

const { Bodies, Body, Composite, Engine } = Matter;

export interface MarkPlan {
  /** The bird flies to this mark and strikes it itself. */
  visited: boolean;
  /** Its words drop to the bottom of the sheet; otherwise it stays, struck through. */
  falls: boolean;
}

/** More visits than this and people wait for the bird. */
const MOST_VISITS = 4;
/** More words than this pile up over the post. */
const MOST_WORDS = 24;

/** What happens to each mark, in reading order, from how many words it has. A mark falls whole or not at all. */
export function fallPlan(wordCounts: readonly number[]): MarkPlan[] {
  let room = MOST_WORDS;
  return wordCounts.map((words, index) => {
    const falls = words > 0 && words <= room;
    if (falls) room -= words;
    return { visited: index < MOST_VISITS, falls };
  });
}

/** Where a word was printed. */
export interface WordBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** How far a word has moved from where it was printed, and how far it has turned. */
export interface Shift {
  x: number;
  y: number;
  angle: number;
}

/** Matter is steadiest at a fixed step. */
const STEP = 1 / 60;
const GRAVITY = 1.05;
const WALL = 100;
const SIDE_GAP = 6;
const FLOOR_GAP = 8;
/** A pile that still trembles this long after the last drop is called still, so drawing can stop. */
const LONGEST_FALL = 8;

/** Struck words falling to the bottom of a sheet. No drawing in it, and the same words always fall the same way. */
export class WordPile {
  private readonly engine = Engine.create({ gravity: { x: 0, y: GRAVITY, scale: 0.001 }, enableSleeping: true });
  private readonly bodies: Matter.Body[] = [];
  private owed = 0;
  private falling = 0;
  private seed = 7;

  constructor(width: number, height: number) {
    const wall = { isStatic: true, friction: 0.8 };
    const tall = height + 900;
    Composite.add(this.engine.world, [
      Bodies.rectangle(width / 2, height - FLOOR_GAP + WALL / 2, width + 4 * WALL, WALL, wall),
      Bodies.rectangle(SIDE_GAP - WALL / 2, height / 2 - 300, WALL, tall, wall),
      Bodies.rectangle(width - SIDE_GAP + WALL / 2, height / 2 - 300, WALL, tall, wall),
    ]);
  }

  /** Lets words go. Each returned function tells where that word is now. */
  drop(words: readonly WordBox[]): (() => Shift)[] {
    this.falling = 0;
    return words.map((word, index) => {
      const from = { x: word.x + word.w / 2, y: word.y + word.h / 2 };
      const body = Bodies.rectangle(from.x, from.y, word.w + 4, word.h * 0.75, {
        friction: 0.6,
        restitution: 0.28,
        density: 0.002,
        chamfer: { radius: Math.min(4, word.h / 4) },
      });
      // A small hop first, each word a little later than the one before it.
      Body.setVelocity(body, { x: this.random() * 3, y: -2.6 - Math.min(index, 6) * 0.5 });
      Body.setAngularVelocity(body, this.random() * 0.09);
      Composite.add(this.engine.world, body);
      this.bodies.push(body);
      return () => ({ x: body.position.x - from.x, y: body.position.y - from.y, angle: body.angle });
    });
  }

  step(dt: number): void {
    if (this.resting()) return;
    this.owed += dt;
    for (; this.owed >= STEP; this.owed -= STEP) {
      this.falling += STEP;
      Engine.update(this.engine, STEP * 1000);
    }
  }

  resting(): boolean {
    return this.falling >= LONGEST_FALL || this.bodies.every((body) => body.isSleeping);
  }

  settle(): void {
    while (!this.resting()) this.step(STEP);
  }

  /** From -0.5 to 0.5. */
  private random(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647 - 0.5;
  }
}
