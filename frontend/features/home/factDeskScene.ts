import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { clamp } from "@/features/bird/geometry";
import type { Box } from "@/features/bird/ink";
import { act, wait } from "@/features/bird/steps";
import { CardTable, type Lie } from "@/features/home/cardTable";
import type { Slots } from "@/features/home/factDesk";
import { homeOf, tiltOf } from "@/features/home/layCards";

/** What a dragged card changes on the page. */
export interface DeskHands {
  slots(): Slots;
  /** False when the sheet is full. */
  put(id: string): boolean;
  takeOff(id: string): void;
}

export interface FactDeskScene extends Scene {
  /** A card was picked with a click: the bird brings it, or it goes by itself while the bird is busy. */
  fetch(id: string): void;
  sendHome(id: string): void;
}

/** Less than this is a click with an unsteady hand. */
const DRAG_FROM = 6;

const middle = (box: Box, angle: number): Lie => ({ x: box.x + box.w / 2, y: box.y + box.h / 2, angle });

/** Fact cards on the desk: a mouse can toss them onto the sheet, and the bird fetches the ones that are clicked. */
export function factDeskScene(stage: BirdStage, root: HTMLElement, hands: DeskHands): FactDeskScene {
  const els = [...root.querySelectorAll<HTMLElement>("[data-card]")];
  for (const el of els) el.style.transform = "";
  const sheetEl = root.querySelector("[data-sheet]");
  if (!sheetEl) throw new Error("The fact desk needs a sheet");
  const sheet = stage.box(sheetEl);
  const places = [...root.querySelectorAll("[data-slot]")].map((el) => middle(stage.box(el), 0));
  const cards = els.map((el, index) => {
    const box = stage.box(homeOf(el));
    const id = el.dataset.card ?? "";
    return { id, el, w: box.w, h: box.h, home: middle(box, tiltOf(index, box.w)), slot: places[hands.slots().indexOf(id)] };
  });
  const table = new CardTable(stage.width, stage.height, cards);
  const listening = new AbortController();
  let carried: string | null = null;

  const placeOf = (id: string): Lie | undefined => places[hands.slots().indexOf(id)];
  const overSheet = ({ x, y }: Lie): boolean => x > sheet.x && x < sheet.x + sheet.w && y > sheet.y && y < sheet.y + sheet.h;
  const cardOf = (id: string) => cards.find((card) => card.id === id);

  function settleOnSheet(id: string): void {
    const place = placeOf(id);
    if (place) table.placeOn(id, place);
    else table.sendHome(id);
    stage.wake();
  }

  function sendHome(id: string): void {
    if (carried === id) carried = null;
    table.sendHome(id);
    stage.wake();
  }

  function fetch(id: string): void {
    const place = placeOf(id);
    const card = cardOf(id);
    if (!place || !card || !stage.idle) return settleOnSheet(id);
    const from = table.at(id);
    const still = (): boolean => placeOf(id) !== undefined && table.loose(id);
    stage.add([
      stage.flyTo({ x: from.x + 70 * stage.scale, y: from.y - card.h * 0.2 }),
      act(() => {
        if (!still()) return;
        const now = table.at(id);
        if (Math.hypot(now.x - from.x, now.y - from.y) < 20) carried = id;
        else settleOnSheet(id);
      }),
      stage.flyTo({ x: place.x + 60 * stage.scale, y: place.y - card.h * 0.15 }),
      act(() => {
        if (carried !== id) return;
        carried = null;
        settleOnSheet(id);
      }),
      wait(0.1),
      stage.flyTo(stage.perch),
      act(() => stage.bird.faceLeft()),
    ]);
  }

  function listen({ id, el }: { id: string; el: HTMLElement }): void {
    const { signal } = listening;
    let start: { x: number; y: number } | null = null;
    let dragged = false;
    const at = (event: PointerEvent): { x: number; y: number } => {
      const corner = root.getBoundingClientRect();
      return { x: event.clientX - corner.left, y: event.clientY - corner.top };
    };
    // A finger scrolls the page over the cards, so on touch they are tapped.
    el.addEventListener("pointerdown", (event) => {
      dragged = false;
      if (event.pointerType === "touch" || event.button !== 0) return;
      start = at(event);
      el.setPointerCapture(event.pointerId);
    }, { signal });
    el.addEventListener("pointermove", (event) => {
      if (!start) return;
      const point = at(event);
      if (!dragged && Math.hypot(point.x - start.x, point.y - start.y) < DRAG_FROM) return;
      if (!dragged) {
        dragged = true;
        if (carried === id) carried = null;
        table.grab(id, start);
        el.style.zIndex = "9";
      }
      table.drag(point);
      stage.wake();
    }, { signal });
    const drop = (): void => {
      start = null;
      if (!dragged || !table.held(id)) return;
      table.letGo();
      el.style.zIndex = "";
      if (overSheet(table.at(id))) {
        hands.put(id);
        settleOnSheet(id);
      } else hands.takeOff(id);
      stage.wake();
    };
    el.addEventListener("pointerup", drop, { signal });
    el.addEventListener("pointercancel", drop, { signal });
    // The browser reports a drag as a click too; that would pick the card a second time.
    el.addEventListener("click", (event) => {
      if (dragged) event.stopPropagation();
      dragged = false;
    }, { signal });
  }
  cards.forEach(listen);

  return {
    steps: [],
    fetch,
    sendHome,
    moves: {
      step(dt) {
        const card = carried === null ? undefined : cardOf(carried);
        if (card) {
          const beak = stage.bird.beak();
          const swing = clamp(-stage.bird.vx * 0.0009, -0.5, 0.5);
          table.carry(card.id, { x: beak.x - Math.sin(swing) * card.h * 0.4, y: beak.y + Math.cos(swing) * card.h * 0.42, angle: swing }, dt);
        }
        table.step(dt);
        // One that was bumped onto the sheet was not picked.
        for (const { id } of cards) if (table.loose(id) && !placeOf(id) && overSheet(table.at(id))) table.sendHome(id);
      },
      draw() {
        for (const { id, el, home } of cards) {
          const { x, y, angle } = table.at(id);
          el.style.transform = `translate(${(x - home.x).toFixed(1)}px, ${(y - home.y).toFixed(1)}px) rotate(${angle.toFixed(4)}rad)`;
        }
      },
      resting: () => carried === null && table.resting(),
      settle() {},
    },
    clear() {
      listening.abort();
      for (const { el } of cards) el.style.transform = el.style.zIndex = "";
    },
  };
}
