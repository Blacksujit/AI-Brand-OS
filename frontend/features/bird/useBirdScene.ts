"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { BirdStage, SceneBuilder } from "@/features/bird/birdStage";

/**
 * "waiting": the drawing code is on its way, so hide what the bird is about to draw.
 * "live": the bird draws. "off": it never came; show the finished marks without it.
 */
export type BirdPhase = "waiting" | "live" | "off";

/** Later than this, a bird flying in would interrupt someone already reading. */
const LATEST_START_MS = 1500;
const PHONE = "(max-width: 639px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

interface BySize {
  desktop: number;
  phone: number;
}

export interface BirdOptions {
  /** A new scene starts whenever this changes. */
  scene: string;
  /** Returns the scene, or loads it. The scene itself reads the screen, so it always sees what is drawn now. */
  load: () => SceneBuilder | Promise<SceneBuilder>;
  scale?: BySize;
  perch?: BySize;
  /** Which windows get the phone size. */
  phone?: string;
  /** It was on this sheet a moment ago, so it stands there instead of flying in. */
  perched?: boolean;
  /** False on a sheet whose own things are clicked and moved: a click there must not finish the scene. */
  clickFinishes?: boolean;
}

export interface BirdRefs<T extends HTMLElement> {
  phase: BirdPhase;
  /** The sheet the bird works on. It must be `position: relative` and hold the `BirdLayer`. */
  stageRef: RefObject<T | null>;
  layerRef: RefObject<SVGSVGElement | null>;
}

const NOTE_SCALE: BySize = { desktop: 0.42, phone: 0.32 };
const NOTE_PERCH: BySize = { desktop: 0.88, phone: 0.82 };

/** How big the bird is in this window, and where it stands. */
function sizeFor({ scale = NOTE_SCALE, perch = NOTE_PERCH, phone = PHONE }: BirdOptions): { scale: number; perch: number } {
  const size = window.matchMedia(phone).matches ? "phone" : "desktop";
  return { scale: scale[size], perch: perch[size] };
}

/** One bird on one sheet. The drawing code loads only here, on the screens that use it. */
export function useBirdScene<T extends HTMLElement>(options: BirdOptions): BirdRefs<T> {
  const stageRef = useRef<T | null>(null);
  const layerRef = useRef<SVGSVGElement | null>(null);
  const birdRef = useRef<BirdStage | null>(null);
  const sizeRef = useRef({ scale: 0, perch: 0 });
  const playedRef = useRef(false);
  const giveUpRef = useRef<(problem?: unknown) => void>(() => {});
  const latest = useRef(options);
  latest.current = options;
  const [phase, setPhase] = useState<BirdPhase>("waiting");

  useEffect(() => {
    let wanted = true;
    function giveUp(problem?: unknown): void {
      if (!wanted) return;
      wanted = false;
      clearTimeout(tooLate);
      if (problem) console.error("The bird could not draw; showing the marks without it.", problem);
      birdRef.current?.destroy();
      birdRef.current = null;
      setPhase("off");
    }
    giveUpRef.current = giveUp;
    const hurry = (): void => {
      if (latest.current.clickFinishes !== false) birdRef.current?.hurry();
    };
    const tooLate = setTimeout(() => giveUp(), LATEST_START_MS);
    const { load } = latest.current;
    const sheet = stageRef.current;

    Promise.all([import("@/features/bird/birdStage"), load(), document.fonts.ready])
      .then(([{ BirdStage }]) => {
        const layer = layerRef.current;
        if (!wanted || !sheet || !layer) return;
        clearTimeout(tooLate);
        const size = sizeFor(latest.current);
        sizeRef.current = size;
        birdRef.current = new BirdStage(sheet, layer, { ...size, onError: giveUp });
        playedRef.current = false;
        setPhase("live");
      })
      .catch(giveUp);
    sheet?.addEventListener("click", hurry);
    return () => {
      wanted = false;
      clearTimeout(tooLate);
      sheet?.removeEventListener("click", hurry);
      birdRef.current?.destroy();
      birdRef.current = null;
    };
  }, []);

  const { scene } = options;
  useEffect(() => {
    if (phase !== "live") return;
    let wanted = true;
    Promise.resolve(latest.current.load())
      .then((build) => {
        const bird = birdRef.current;
        if (!wanted || !bird) return;
        const first = !playedRef.current;
        playedRef.current = true;
        if (window.matchMedia(REDUCED).matches) bird.show(build);
        else bird.play(build, !first ? "here" : latest.current.perched ? "perch" : "right");
      })
      .catch((problem: unknown) => giveUpRef.current(problem));
    return () => {
      wanted = false;
    };
  }, [phase, scene]);

  // The window crossed into another layout: a bird of the new size stands on the finished scene.
  useEffect(() => {
    if (phase !== "live") return;
    let wanted = true;
    const refit = (): void => {
      const size = sizeFor(latest.current);
      if (size.scale === sizeRef.current.scale && size.perch === sizeRef.current.perch) return;
      sizeRef.current = size;
      Promise.all([import("@/features/bird/birdStage"), latest.current.load()])
        .then(([{ BirdStage }, build]) => {
          const [sheet, layer] = [stageRef.current, layerRef.current];
          if (!wanted || !birdRef.current || !sheet || !layer) return;
          birdRef.current.destroy();
          birdRef.current = new BirdStage(sheet, layer, { ...size, onError: (problem) => giveUpRef.current(problem) });
          playedRef.current = true;
          birdRef.current.show(build);
        })
        .catch((problem: unknown) => giveUpRef.current(problem));
    };
    refit();
    window.addEventListener("resize", refit);
    return () => {
      wanted = false;
      window.removeEventListener("resize", refit);
    };
    // The numbers, not the objects: screens build these on every render.
  }, [phase, options.scale?.desktop, options.scale?.phone, options.perch?.desktop, options.perch?.phone]);

  return { phase, stageRef, layerRef };
}
