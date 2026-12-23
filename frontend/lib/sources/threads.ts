/** The red threads on the finished post (spec 038, canvas row 15). Pure path maths: the screen measures the dots. */
export interface Point {
  x: number;
  y: number;
}

/** Room for the lanes at the right of a phone's sheet, and the gap between two of them, in px. */
const LANE_FIRST = 8;
const LANE_GAP = 12;
const LANE_LAST = 50;
/** Dots closer than this side to side are in one lane: the phone layout, card under line. */
const SAME_LANE = 24;

/** How far from the sheet's right edge the thread of card `index` of `count` runs on a phone. Many cards sit closer. */
export function laneOffset(index: number, count: number): number {
  const gap = count > 1 ? Math.min(LANE_GAP, (LANE_LAST - LANE_FIRST) / (count - 1)) : 0;
  return LANE_FIRST + index * gap;
}

const at = ({ x, y }: Point): string => `${round(x)} ${round(y)}`;
const round = (value: number): number => Math.round(value * 10) / 10;

/** From a line's dot to its card's dot: a slack curve across the page, or a nearly straight drop within a lane. */
export function threadPath(from: Point, to: Point): string {
  const across = Math.abs(to.x - from.x);
  if (across < SAME_LANE) {
    const drop = to.y - from.y;
    return `M${at(from)} C${at({ x: from.x - 3, y: from.y + drop / 3 })} ${at({ x: to.x + 3, y: from.y + (drop * 2) / 3 })} ${at(to)}`;
  }
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + across * 0.42 };
  return `M${at(from)} Q${at(middle)} ${at(to)}`;
}

/** A thread that reaches nothing: the line has no source. */
export function loosePath(from: Point, length: number): string {
  return `M${at(from)} L${at({ x: from.x + 1, y: from.y + length })}`;
}
