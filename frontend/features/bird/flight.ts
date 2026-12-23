import { clamp, ease, pose } from "@/features/bird/geometry";

/** Where the pen tip is, left of the feet, when the bird crouches to write. In drawing units. */
export const PEN_TIP = -88;
/** Where the pen tip is from the feet when it stands tall, carrying something. In drawing units. */
export const STANDING_BEAK = { x: -104, y: -134 } as const;
/** The bird always arrives: after this many seconds in the air it is put down where it was going. */
const LONGEST_FLIGHT = 4;

interface Spring {
  x: number;
  v: number;
}
const still = (): Spring => ({ x: 0, v: 0 });

function pull(spring: Spring, stiffness: number, drag: number, force: number, dt: number): void {
  spring.v += (-stiffness * spring.x - drag * spring.v + force) * dt;
  spring.x += spring.v * dt;
}

export interface Spot {
  x: number;
  y: number;
}

/**
 * The bird's body and flight, with no drawing in it. It steers to a spot, flaps when it needs lift, glides when it
 * does not, flares and lands. `x`, `y` are where its feet are.
 */
export class BirdFlight {
  readonly scale: number;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** 0 stands tall, 1 bent down to write. */
  crouch = 0;
  drop = 0;
  open = 0;
  tuck = 0;
  /** 1 faces left, as drawn; -1 faces right; between them it is turning. */
  face = 1;
  phase = 0;
  amp = 1;
  glide = 0;
  pitch = 0;
  crest = still();
  tail = still();
  squash = still();
  time = 0;

  private flying = false;
  private writing = false;
  private facing = 1;
  private windup = 0;
  private target: Spot | null = null;
  private distance = 300;
  private topSpeed = 300;
  private airTime = 0;

  constructor(scale: number) {
    this.scale = scale;
  }

  /** Puts it down at a spot at once, or in the air there. */
  place(spot: Spot, inAir = false): void {
    Object.assign(this, { x: spot.x, y: spot.y, vx: 0, vy: 0, crouch: 0, drop: 0, open: inAir ? 1 : 0, tuck: inAir ? 1 : 0 });
    Object.assign(this, { face: 1, facing: 1, amp: 1, glide: 0, pitch: 0, phase: 0, windup: 0, target: null });
    this.crest = still();
    this.tail = still();
    this.squash = still();
    this.flying = inAir;
    this.writing = false;
  }

  flyTo(spot: Spot): void {
    this.target = spot;
    this.distance = Math.max(60, Math.hypot(spot.x - this.x, spot.y - this.y));
    this.topSpeed = clamp(this.distance * 1.9, 300, 1050);
    this.airTime = 0;
    this.writing = false;
    if (!this.flying) this.windup = 0.13;
  }

  /** Puts the pen on a point while the feet stay on `ground`. */
  penAt(x: number, y: number, ground: number): void {
    this.flying = false;
    this.target = null;
    this.windup = 0;
    this.facing = 1;
    this.face = 1;
    this.crouch = 1;
    this.writing = true;
    this.x = x - PEN_TIP * this.scale;
    this.y = ground;
    this.drop = (y - ground) / this.scale;
  }

  penUp(): void {
    this.writing = false;
  }

  faceLeft(): void {
    this.facing = 1;
  }

  busy(): boolean {
    return this.flying || this.windup > 0 || Math.abs(this.crouch - (this.writing ? 1 : 0)) > 0.06;
  }

  /** Where the pen tip is now, for carrying things. */
  beak(): Spot {
    const angle = ((-45 * this.crouch + this.pitch) * Math.PI) / 180;
    const [x, y] = [-104, -20];
    const body = pose(this.crouch, this.drop, this.tuck).y;
    return {
      x: this.x + this.scale * this.face * (x * Math.cos(angle) - y * Math.sin(angle)),
      y: this.y + this.scale * (-60 + body + x * Math.sin(angle) + y * Math.cos(angle)),
    };
  }

  step(dt: number): void {
    this.time += dt;
    let push: Spot = { x: 0, y: 0 };
    if (this.windup > 0) this.crouchToJump(dt);
    else if (this.flying) push = this.steer(this.target ?? { x: this.x, y: this.y }, dt);
    else this.settle(dt);
    this.face = ease(this.face, this.facing, 14, dt);
    const idle = !this.flying;
    pull(this.crest, 190, 9, clamp(push.x * this.facing * 0.02 + push.y * 0.012, -90, 90) * 6 + (idle ? Math.sin(this.time * 2.1) * 30 : 0), dt);
    pull(this.tail, 150, 10, clamp(-push.y * 0.02, -60, 60) * 5 + (idle && this.time % 2.9 < 0.12 ? 900 : 0), dt);
    pull(this.squash, 420, 17, 0, dt);
  }

  private crouchToJump(dt: number): void {
    this.windup -= dt;
    this.crouch = ease(this.crouch, 0.55, 22, dt);
    this.drop = 0;
    if (this.windup > 0) return;
    this.flying = true;
    this.vy = -clamp(this.distance * 0.9, 160, 420);
    this.squash.v = -5;
  }

  private steer(target: Spot, dt: number): Spot {
    this.airTime += dt;
    const dx = target.x - this.x;
    const left = Math.hypot(dx, target.y - this.y);
    const far = clamp(Math.abs(dx) / (this.distance * 0.75), 0, 1);
    const arc = clamp(this.distance * 0.3, 24, 150) * Math.sin(far * Math.PI * 0.5);
    const dy = target.y - arc - this.y;
    const length = Math.hypot(dx, dy) || 1;
    const speed = Math.max(110, this.topSpeed * Math.min(1, left / (this.distance * 0.42 + 30)));
    let ax = ((dx / length) * speed - this.vx) * 8;
    let ay = ((dy / length) * speed - this.vy) * 8;
    const most = this.topSpeed * 7;
    const pushed = Math.hypot(ax, ay);
    if (pushed > most) {
      ax *= most / pushed;
      ay *= most / pushed;
    }
    this.vx += ax * dt;
    this.vy += ay * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (Math.abs(this.vx) > 60) this.facing = this.vx > 0 ? -1 : 1;

    // Flapping makes the lift, so a climb or a flare beats fast and a fall glides.
    const near = left < 90 * this.scale + 30;
    const need = clamp(-this.vy / 260 + 0.35 - ay / 3500 + (near ? 0.7 : 0), 0, 1.5);
    const gliding = need < 0.22 && !near;
    this.glide = ease(this.glide, gliding ? 1 : 0, 9, dt);
    this.amp = ease(this.amp, gliding ? 0.1 : clamp(0.65 + need * 0.4, 0.6, 1.15), 10, dt);
    this.phase += dt * (15 + need * 13 + (5 - 15 - need * 13) * this.glide);
    this.open = ease(this.open, 1, 20, dt);
    this.crouch = ease(this.crouch, 0, 12, dt);
    this.tuck = ease(this.tuck, near ? 0 : 1, near ? 14 : 9, dt);
    const nose = near ? 26 : clamp(-this.vy * 0.05, -34, 20) - clamp(Math.abs(this.vx) * 0.012, 0, 12);
    this.pitch = ease(this.pitch, nose, 9, dt);

    if (left < 7 || this.airTime > LONGEST_FLIGHT) this.land(target);
    return { x: ax, y: ay };
  }

  private land(spot: Spot): void {
    this.squash.v = clamp(Math.hypot(this.vx, this.vy) / 36, 2.5, 6);
    Object.assign(this, { x: spot.x, y: spot.y, vx: 0, vy: 0, flying: false, target: null });
  }

  private settle(dt: number): void {
    this.open = ease(this.open, 0, 17, dt);
    this.tuck = ease(this.tuck, 0, 22, dt);
    this.pitch = ease(this.pitch, 0, 13, dt);
    this.crouch = ease(this.crouch, this.writing ? 1 : 0, 20, dt);
    if (!this.writing) this.drop = 0;
  }
}
