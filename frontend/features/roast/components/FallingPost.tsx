"use client";

import { useRef } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { MarkedPost } from "@/features/roast/components/MarkedPost";

const BIRD_SCALE = { desktop: 0.34, phone: 0.28 };

interface FallingPostProps {
  text: string;
  phrases: readonly string[];
}

/** The marked post with the bird at work on it: it strikes the filler, and the words fall out. Leave room above for the bird. */
export function FallingPost({ text, phrases }: FallingPostProps) {
  const pileRef = useRef<HTMLDivElement>(null);
  const { phase, stageRef, layerRef } = useBirdScene<HTMLDivElement>({
    scene: JSON.stringify([text, phrases]),
    scale: BIRD_SCALE,
    load: async () => {
      const { fallingScene } = await import("@/features/roast/fallingScene");
      return (stage: BirdStage): Scene => {
        const marks = [...(stageRef.current?.querySelectorAll<HTMLElement>("mark") ?? [])];
        return pileRef.current ? fallingScene(stage, marks, pileRef.current) : { steps: [] };
      };
    },
  });

  return (
    <div ref={stageRef} className="relative">
      <MarkedPost text={text} phrases={phrases} pen={phase === "off" ? "page" : "bird"} roomBelow />
      <div ref={pileRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-[17px] text-foreground" />
      <BirdLayer layerRef={layerRef} />
    </div>
  );
}
