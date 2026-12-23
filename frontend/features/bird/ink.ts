import { getStroke } from "perfect-freehand";

export type InkPoint = [x: number, y: number, pressure: number];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A filled outline for a pen line that swells and thins with pressure. */
export function inkPath(points: readonly InkPoint[], size: number, taper = 0): string {
  const outline = getStroke([...points], {
    size,
    thinning: 0.65,
    smoothing: 0.6,
    streamline: 0.2,
    simulatePressure: false,
    start: { taper },
    end: { taper: 0 },
  });
  if (outline.length === 0) return "";
  return `M${outline.map(([x = 0, y = 0]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;
}

const STRIKE_PARTS = 26;

/** One quick stroke through a line of text, a little past both ends. */
export function strikePoints(box: Box): InkPoint[] {
  return Array.from({ length: STRIKE_PARTS + 1 }, (_, part) => {
    const u = part / STRIKE_PARTS;
    return [
      box.x - 5 + (box.w + 12) * u,
      box.y + box.h * 0.56 + 3 - 6 * u + Math.sin(u * 7) * 1.8,
      0.35 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.25)),
    ];
  });
}

/** Handwriting too small to read: loops of uneven height, with a flat join between words. */
export function scribblePoints(box: Box, seed: number): InkPoint[] {
  const parts = Math.max(2, Math.round(box.w / 1.6));
  return Array.from({ length: parts + 1 }, (_, part) => {
    const x = (box.w * part) / parts;
    const word = Math.sin(x * 0.047 + seed * 2.1) > -0.86 ? 1 : 0.06;
    const height = box.h * (0.2 + 0.13 * Math.sin(x * 0.21 + seed) + 0.07 * Math.sin(x * 0.083 + seed * 3)) * word;
    return [
      box.x + x + Math.cos(x * 0.5) * 2.4 * word,
      box.y + box.h * 0.66 - height * (1 + Math.sin(x * 0.5)),
      0.42 + 0.2 * Math.sin(x * 0.5),
    ];
  });
}
