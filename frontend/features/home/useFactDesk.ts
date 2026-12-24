"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene, type BirdRefs } from "@/features/bird/useBirdScene";
import { putOn, takeOff, type Slots } from "@/features/home/factDesk";
import type { DeskHands, FactDeskScene } from "@/features/home/factDeskScene";
import { layCards } from "@/features/home/layCards";
import { journeyBird } from "@/features/layout/bird";

const REDUCED = "(prefers-reduced-motion: reduce)";

interface FactDesk {
  bird: BirdRefs<HTMLDivElement>;
  /** Someone tried to add one more than fits. */
  full: boolean;
  toggle: (id: string) => void;
}

/** Picking facts. The page's own state changes at once; the cards and the bird catch up, or jump there when nothing may move. */
export function useFactDesk(hand: readonly string[], slots: Slots, onSlots: (slots: Slots) => void, desk: boolean): FactDesk {
  const [full, setFull] = useState(false);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const sceneRef = useRef<{ key: string; desk: FactDeskScene } | null>(null);
  const layRef = useRef<() => void>(() => {});
  const key = JSON.stringify(hand);

  function change(next: Slots | null): boolean {
    setFull(next === null);
    if (!next) return false;
    slotsRef.current = next;
    onSlots(next);
    return true;
  }
  const hands: DeskHands = {
    slots: () => slotsRef.current,
    put: (id) => change(putOn(slotsRef.current, id)),
    takeOff: (id) => void change(takeOff(slotsRef.current, id)),
  };

  const bird = useBirdScene<HTMLDivElement>({
    scene: key,
    ...journeyBird(desk),
    clickFinishes: false,
    load: async () => {
      const { factDeskScene } = await import("@/features/home/factDeskScene");
      return (stage: BirdStage): Scene => {
        sceneRef.current = null;
        const root = bird.stageRef.current;
        if (!root) return { steps: [] };
        if (window.matchMedia(REDUCED).matches) {
          layCards(root, slotsRef.current);
          return { steps: [] };
        }
        const scene = factDeskScene(stage, root, hands);
        sceneRef.current = { key, desk: scene };
        return scene;
      };
    },
  });
  const { phase, stageRef } = bird;

  // Until the bird is here, without it, and under reduced motion the cards simply lie where they belong.
  layRef.current = () => {
    if (phase === "off") sceneRef.current = null;
    if (stageRef.current && sceneRef.current?.key !== key) layCards(stageRef.current, slotsRef.current);
  };
  useLayoutEffect(() => layRef.current(), [key, slots, phase]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const resize = new ResizeObserver(() => layRef.current());
    resize.observe(stage);
    // The writing can push the places down while the whole desk stays the same size.
    const sheet = stage.querySelector("[data-sheet]");
    if (sheet) resize.observe(sheet);
    return () => resize.disconnect();
  }, [stageRef]);

  function toggle(id: string): void {
    const scene = sceneRef.current?.key === key ? sceneRef.current.desk : null;
    if (slotsRef.current.includes(id)) {
      hands.takeOff(id);
      scene?.sendHome(id);
    } else if (hands.put(id)) scene?.fetch(id);
  }

  return { bird, full, toggle };
}
