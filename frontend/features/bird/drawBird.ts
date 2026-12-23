import type { BirdFlight } from "@/features/bird/flight";
import { clamp, pose, wing } from "@/features/bird/geometry";

type Part = (name: string) => Element;

/** Finds the parts of a drawn `BirdArt` and returns a function that poses them. */
export function birdPainter(bird: SVGGElement): (flight: BirdFlight, resting: boolean) => void {
  const parts = new Map([...bird.querySelectorAll("[data-part]")].map((el) => [el.getAttribute("data-part"), el]));
  const part: Part = (name) => {
    const el = parts.get(name);
    if (!el) throw new Error(`BirdArt has no part "${name}"`);
    return el;
  };
  return (flight, resting) => paint(bird, part, flight, resting);
}

const f = (value: number): string => value.toFixed(2);

function paint(bird: SVGGElement, part: Part, flight: BirdFlight, resting: boolean): void {
  const { x, y, scale, open, amp, phase } = flight;
  const posture = pose(flight.crouch, flight.drop, flight.tuck);
  const bob = open * amp * -5 * Math.sin(phase - 0.6);
  // Side on, it is never thinner than this, so it doesn't vanish while turning.
  const face = Math.abs(flight.face) < 0.12 ? 0.12 * Math.sign(flight.face || 1) : flight.face;
  bird.setAttribute("transform", `translate(${f(x)} ${f(y)}) scale(${f(scale * face)} ${scale})`);
  const squash = clamp(flight.squash.x, -0.22, 0.22);
  part("squash").setAttribute("transform", `scale(${f(1 + squash * 0.7)} ${f(1 - squash)})`);

  const lean = -45 * flight.crouch + flight.pitch;
  const body = `translate(0 ${f(posture.y + bob)}) rotate(${f(lean)} 0 -60) translate(0 -70) scale(${f(1 + 0.07 * open)} ${f(1 - 0.06 * open)}) translate(0 70)`;
  part("body").setAttribute("transform", body);
  part("far-body").setAttribute("transform", body);
  part("legs").setAttribute("d", posture.legs);
  part("thigh").setAttribute("transform", `translate(0 ${f(bob)}) ${posture.thigh}`);
  part("crest").setAttribute("transform", `rotate(${f(clamp(flight.crest.x * 8 + open * 16, -30, 46))} 8 -132)`);
  part("tail").setAttribute("transform", `rotate(${f(clamp(flight.tail.x * 6 + open * 7, -24, 28))} 54 -72)`);

  const spread = open > 0.12;
  part("folded-wing").setAttribute("display", spread ? "none" : "inline");
  for (const side of ["near", "far"] as const) {
    part(side).setAttribute("display", spread ? "inline" : "none");
    if (!spread) continue;
    const { outline, ribs } = wing(flight, side);
    part(`${side}-fill`).setAttribute("d", outline);
    part(`${side}-line`).setAttribute("d", outline);
    part(`${side}-ribs`).setAttribute("d", ribs);
  }
  const blinking = !resting && flight.time % 3.1 > 2.98;
  part("pupil").setAttribute("opacity", blinking ? "0" : "1");
}
