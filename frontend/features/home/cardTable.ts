import Matter from "matter-js";
import { clamp, ease } from "@/features/bird/geometry";

const { Bodies, Body, Composite, Constraint, Engine } = Matter;

/** Where a card's middle is, and how far it is turned. */
export interface Lie {
  x: number;
  y: number;
  angle: number;
}

export interface CardSpec {
  id: string;
  w: number;
  h: number;
  /** Its own place on the desk. */
  home: Lie;
  /** Its place on the sheet, when it starts there. */
  slot?: Lie;
}

interface Card {
  body: Matter.Body;
  home: Lie;
  /** loose: tossed about; gliding: on its way to `to`; held: under the pointer; carried: moved from outside. */
  state: "loose" | "gliding" | "held" | "carried" | "placed";
  to: Lie;
  /** Where a glide ends: fixed on the sheet, or loose on the desk. */
  thenPlaced: boolean;
}

const STEP = 1 / 60;
const WALL = 100;
/** A tilted card may lean this far past the edge. */
const EDGE = 10;
const GLIDE = 11;
/** What a card bumps into. */
const WALLS = 2;
const ALL = 0xffffffff;
const NOTHING = 0;

/** Paper cards on a desk seen from above: no gravity, they slide, bump and stop. No drawing in it. */
export class CardTable {
  private readonly engine = Engine.create({ gravity: { x: 0, y: 0 } });
  private readonly cards = new Map<string, Card>();
  private readonly width: number;
  private readonly height: number;
  private grip: { id: string; pull: Matter.Constraint } | null = null;
  private owed = 0;

  constructor(width: number, height: number, cards: readonly CardSpec[]) {
    this.width = width;
    this.height = height;
    const wall = { isStatic: true, collisionFilter: { category: WALLS } };
    const [across, down] = [width + 4 * WALL, height + 4 * WALL];
    Composite.add(this.engine.world, [
      Bodies.rectangle(width / 2, -EDGE - WALL / 2, across, WALL, wall),
      Bodies.rectangle(width / 2, height + EDGE + WALL / 2, across, WALL, wall),
      Bodies.rectangle(-EDGE - WALL / 2, height / 2, WALL, down, wall),
      Bodies.rectangle(width + EDGE + WALL / 2, height / 2, WALL, down, wall),
    ]);
    for (const { id, w, h, home, slot } of cards) {
      const at = slot ?? home;
      const body = Bodies.rectangle(at.x, at.y, w, h, { frictionAir: 0.075, restitution: 0.35, angle: at.angle });
      const card: Card = { body, home, state: slot ? "placed" : "loose", to: at, thenPlaced: slot !== undefined };
      this.bump(card, slot ? NOTHING : ALL);
      this.cards.set(id, card);
      Composite.add(this.engine.world, body);
    }
  }

  at(id: string): Lie {
    const { position, angle } = this.card(id).body;
    return { x: position.x, y: position.y, angle };
  }

  /** Lying on the desk, not on its way anywhere. */
  loose(id: string): boolean {
    return this.card(id).state === "loose";
  }

  held(id: string): boolean {
    return this.grip?.id === id;
  }

  grab(id: string, point: { x: number; y: number }): void {
    this.letGo();
    const card = this.card(id);
    card.state = "held";
    this.bump(card, WALLS);
    const { x, y } = card.body.position;
    const pull = Constraint.create({
      pointA: { ...point },
      bodyB: card.body,
      pointB: { x: point.x - x, y: point.y - y },
      stiffness: 0.18,
      damping: 0.12,
      length: 0,
    });
    this.grip = { id, pull };
    Composite.add(this.engine.world, pull);
  }

  drag(point: { x: number; y: number }): void {
    // The pointer can leave the desk; the card can't.
    if (this.grip) this.grip.pull.pointA = { x: clamp(point.x, 0, this.width), y: clamp(point.y, 0, this.height) };
  }

  /** The held card slides on with the speed it had. */
  letGo(): void {
    if (!this.grip) return;
    const card = this.card(this.grip.id);
    Composite.remove(this.engine.world, this.grip.pull);
    this.grip = null;
    card.state = "loose";
    this.bump(card, ALL);
  }

  placeOn(id: string, slot: Lie): void {
    this.glide(id, slot, true);
  }

  sendHome(id: string): void {
    this.glide(id, this.card(id).home, false);
  }

  /** Moves a card that something else is carrying. */
  carry(id: string, to: Lie, dt: number): void {
    const card = this.card(id);
    card.state = "carried";
    this.bump(card, NOTHING);
    this.put(card, { ...to, angle: ease(card.body.angle, to.angle, 9, dt) });
  }

  step(dt: number): void {
    for (const card of this.cards.values()) if (card.state === "gliding") this.moveOn(card, dt);
    this.owed += dt;
    for (; this.owed >= STEP; this.owed -= STEP) Engine.update(this.engine, STEP * 1000);
  }

  resting(): boolean {
    return [...this.cards.values()].every(
      ({ state, body }) => state === "placed" || (state === "loose" && body.speed < 0.02 && body.angularSpeed < 0.0005),
    );
  }

  private glide(id: string, to: Lie, thenPlaced: boolean): void {
    if (this.held(id)) this.letGo();
    const card = this.card(id);
    Object.assign(card, { state: "gliding", to, thenPlaced });
    this.bump(card, NOTHING);
  }

  private moveOn(card: Card, dt: number): void {
    const { position, angle } = card.body;
    const next = {
      x: ease(position.x, card.to.x, GLIDE, dt),
      y: ease(position.y, card.to.y, GLIDE, dt),
      angle: ease(angle, card.to.angle, GLIDE, dt),
    };
    const there = Math.hypot(next.x - card.to.x, next.y - card.to.y) < 0.5;
    this.put(card, there ? card.to : next);
    if (!there) return;
    card.state = card.thenPlaced ? "placed" : "loose";
    this.bump(card, card.thenPlaced ? NOTHING : ALL);
  }

  private put(card: Card, lie: Lie): void {
    Body.setPosition(card.body, { x: lie.x, y: lie.y });
    Body.setAngle(card.body, lie.angle);
    Body.setVelocity(card.body, { x: 0, y: 0 });
    Body.setAngularVelocity(card.body, 0);
  }

  /** A card in the hand, in the air or on the sheet doesn't push the others. */
  private bump(card: Card, into: number): void {
    card.body.collisionFilter.mask = into;
  }

  private card(id: string): Card {
    const card = this.cards.get(id);
    if (!card) throw new Error(`No card ${id} on this desk`);
    return card;
  }
}
