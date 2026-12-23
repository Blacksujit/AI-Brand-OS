/**
 * The bird's shape as SVG path data (DESIGN.md "The bird"). Pure functions of its posture.
 * The numbers were tuned by eye on the approved canvas (specs/038-onboarding): change them only against a drawing.
 */
export type Point = readonly [x: number, y: number];

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
/** Moves `from` toward `to` by the same amount per second at any frame rate. */
export const ease = (from: number, to: number, rate: number, dt: number): number => lerp(from, to, 1 - Math.exp(-rate * dt));

const round = (value: number): number => Math.round(value * 10) / 10;
const text = (x: number, y: number): string => `${round(x)} ${round(y)}`;
const mix = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export interface Pose {
  /** How far the body sits above the feet (negative is up). */
  y: number;
  legs: string;
  thigh: string;
}

/** `crouch` 0 stands tall, 1 bends down to write; `drop` lowers the body while writing; `tuck` folds the legs back in flight. */
export function pose(crouch: number, drop: number, tuck: number): Pose {
  const y = drop * crouch - 54 * (1 - crouch);
  const leg = (hip: number, foot: number): string => {
    const at = (standing: Point, folded: Point): string => {
      const [x, height] = mix(standing, folded, tuck);
      return text(x, height);
    };
    const top = at([hip, y - 30], [hip + 4, y - 34]);
    const knee = at([lerp(hip + 9, hip + 26, crouch), lerp(-42, -24, crouch)], [hip + 26, y - 10]);
    const ankle = at([foot, -3], [hip + 66, y - 8]);
    const toe = at([foot - 13, 0], [hip + 82, y - 14]);
    const heel = at([foot + 11, 0], [hip + 80, y + 1]);
    return `M${top} L${knee} L${ankle} M${toe} L${ankle} L${heel}`;
  };
  return {
    y,
    legs: `${leg(-2, -4)} ${leg(22, 24)}`,
    thigh: `translate(0 ${round(y)}) rotate(${round(-58 * tuck)} 8 -42)`,
  };
}

/** A wing is never drawn thinner than this at mid-stroke, so its turn takes one frame and never shows as a scribble. */
const MIN_SPREAD = 0.42;
/** Six feathers: where each sits along the arm, how far it turns to the tail, and its length. */
const FEATHERS: readonly (readonly [along: number, turn: number, length: number])[] = [
  [1, 0, 84],
  [0.88, 0.24, 82],
  [0.74, 0.46, 76],
  [0.58, 0.66, 68],
  [0.4, 0.82, 60],
  [0.2, 0.95, 50],
];

export interface WingState {
  /** Where the beat is, in radians. */
  phase: number;
  /** How hard it beats. */
  amp: number;
  /** 0 folded, 1 spread. */
  open: number;
  /** 0 beating, 1 held out. */
  glide: number;
}

/** One wing: a fan of rounded feathers on a two-part arm. */
export function wing({ phase, amp, open, glide }: WingState, side: "near" | "far"): { outline: string; ribs: string } {
  const beat = Math.sin(phase);
  const raw = lerp(beat * Math.min(1, amp), 0.5 + 0.12 * beat, glide);
  const up = raw < 0 ? -1 : 1;
  const spread = up * Math.max(MIN_SPREAD, Math.abs(raw));
  const lag = clamp(Math.sin(phase - 0.7) * up * 0.5 + 0.5, 0, 1);
  const size = (0.35 + 0.65 * open) * (side === "far" ? 0.8 : 0.94);
  const origin: Point = side === "far" ? [30, -96] : [4, -86];
  const elbow: Point = [-4 + 10 * (1 - Math.abs(spread)), -spread * 58];
  const tip: Point = [elbow[0] + 22 + 34 * (1 - Math.abs(spread)) + 16 * (1 - lag), elbow[1] - spread * lerp(62, 86, lag)];

  const lead = (u: number): Point => (u < 0.45 ? mix([-14, 0], elbow, u / 0.45) : mix(elbow, tip, (u - 0.45) / 0.55));
  const at = (p: Point): string => text(origin[0] + p[0] * size, origin[1] + p[1] * size);
  const armLength = Math.hypot(tip[0] - elbow[0], tip[1] - elbow[1]) || 1;
  const arm: Point = [(tip[0] - elbow[0]) / armLength, (tip[1] - elbow[1]) / armLength];

  const feathers = FEATHERS.map(([along, turn, length], index) => {
    const root = lead(along);
    const x = lerp(arm[0] + 0.25, 1, turn);
    const y = lerp(arm[1], -up * 0.06, turn);
    const norm = Math.hypot(x, y) || 1;
    const way: Point = [x / norm, y / norm];
    const across: Point = [-way[1] * up, way[0] * up];
    const reach = length * (0.72 + 0.28 * open) * (0.8 + 0.2 * Math.abs(spread));
    return {
      half: 9.5 - index * 0.3,
      point: (l: number, w: number): Point => [
        root[0] + way[0] * reach * l + across[0] * w,
        root[1] + way[1] * reach * l + across[1] * w,
      ],
    };
  });

  let outline = `M${at([-14, 2 * up])} Q${at([elbow[0] - 12, elbow[1] * 0.55])} ${at(elbow)}`;
  outline += ` Q${at([lerp(elbow[0], tip[0], 0.4) - 7, lerp(elbow[1], tip[1], 0.55)])} ${feathers[0] ? at(feathers[0].point(0.3, -7)) : at(tip)}`;
  let ribs = "";
  feathers.forEach((feather, index) => {
    const { half, point } = feather;
    outline += ` L${at(point(0.8, -half))} C${at(point(1.03, -half))} ${at(point(1.03, half))} ${at(point(0.8, half))}`;
    const next = feathers[index + 1];
    if (next) outline += ` L${at(mix(point(0.5, half * 0.8), next.point(0.5, -half * 0.8), 0.5))}`;
    ribs += `M${at(point(0.42, 0))} L${at(point(0.74, 0))} `;
  });
  outline += ` C${at([34, 20 * up])} ${at([-12, 30 * up])} ${at([-14, 2 * up])} Z`;
  return { outline, ribs: ribs.trimEnd() };
}
