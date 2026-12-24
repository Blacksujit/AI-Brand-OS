import type { Fact } from "@/lib/vault/vault";

/** Facts one post starts from. More than this and it stops being about one thing. */
export const MOST_PICKED = 3;
/** Cards on the desk at once. */
export const HAND_SIZE = 6;

/** What lies on the sheet: one place per slot, a fact's id or nothing. */
export type Slots = readonly (string | null)[];

export function emptySlots(factCount: number): Slots {
  return Array.from({ length: Math.min(MOST_PICKED, factCount) }, () => null);
}

/** The slots after facts came or went: as many places as there may be now, and nothing in them that no longer exists. */
export function fitSlots(slots: Slots, ids: readonly string[]): Slots {
  const places = emptySlots(ids.length);
  const held = slots.map((id) => (id !== null && ids.includes(id) ? id : null));
  const fitted = places.map((_, index) => held[index] ?? null);
  return held.slice(places.length).reduce<Slots>((onSheet, id) => (id === null ? onSheet : (putOn(onSheet, id) ?? onSheet)), fitted);
}

/** The cards after facts came or went: cards still there keep their order, picked ones always show, new ones fill up. */
export function fitHand(hand: readonly string[], ids: readonly string[], slots: Slots): string[] {
  const kept = hand.filter((id) => ids.includes(id));
  let room = HAND_SIZE - slots.filter((id) => id !== null).length;
  return [...kept, ...ids.filter((id) => !kept.includes(id))].filter((id) => slots.includes(id) || room-- > 0);
}

/** Slots as they were kept; anything else is an empty sheet. */
export function parseSlots(raw: unknown): Slots {
  if (!Array.isArray(raw)) return [];
  const slots = raw.slice(0, MOST_PICKED).map((id) => (typeof id === "string" ? id : null));
  return slots.map((id, index) => (slots.indexOf(id) === index ? id : null));
}

/** The slots with this fact in the first free one, or null when the sheet is full. A fact already there stays put. */
export function putOn(slots: Slots, id: string): Slots | null {
  if (slots.includes(id)) return slots;
  const free = slots.indexOf(null);
  return free < 0 ? null : slots.map((held, index) => (index === free ? id : held));
}

export function takeOff(slots: Slots, id: string): Slots {
  return slots.map((held) => (held === id ? null : held));
}

/** The next cards for the desk. Picked cards keep their place; the others make room for facts not shown yet, then start over. */
export function nextHand(ids: readonly string[], hand: readonly string[], slots: Slots): string[] {
  const picked = (id: string): boolean => slots.includes(id);
  const lastShown = Math.max(-1, ...hand.filter((id) => !picked(id)).map((id) => ids.indexOf(id)));
  const waiting = [...ids.slice(lastShown + 1), ...ids.slice(0, lastShown + 1)].filter((id) => !picked(id));
  return hand.map((id) => (picked(id) ? id : (waiting.shift() ?? id)));
}

/** The text the editor gets: what was typed, then the picked facts in the order they lie on the sheet. */
export function startingText(draft: string, facts: readonly Fact[], slots: Slots): string {
  const picked = slots.flatMap((id) => facts.find((fact) => fact.id === id)?.text ?? []);
  return [draft.trim(), picked.join("\n")].filter(Boolean).join("\n\n");
}
