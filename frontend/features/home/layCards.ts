import type { Slots } from "@/features/home/factDesk";

const TILTS = [-4, 3, 2, -3, 4, -2];

export function tiltOf(index: number): number {
  return ((TILTS[index % TILTS.length] ?? 0) * Math.PI) / 180;
}

/** The same desk without movement: every card at its place at once. */
export function layCards(root: HTMLElement, slots: Slots): void {
  const places = [...root.querySelectorAll("[data-slot]")].map((el) => el.getBoundingClientRect());
  root.querySelectorAll<HTMLElement>("[data-card]").forEach((el, index) => {
    el.style.transform = "";
    const place = places[slots.indexOf(el.dataset.card ?? "")];
    const box = el.getBoundingClientRect();
    el.style.transform = place
      ? `translate(${place.left + (place.width - box.width) / 2 - box.left}px, ${place.top + (place.height - box.height) / 2 - box.top}px)`
      : `rotate(${tiltOf(index)}rad)`;
  });
}
