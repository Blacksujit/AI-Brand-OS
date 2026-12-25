import type { RefObject } from "react";
import { BirdArt } from "@/features/bird/components/BirdArt";

/**
 * Where the bird and its ink are drawn, over the sheet it sits in. Hidden until `BirdStage` has placed the bird.
 * Never takes a click: the words and controls under it stay usable while it moves.
 */
export function BirdLayer({ layerRef }: { layerRef: RefObject<SVGSVGElement | null> }) {
  return (
    <svg
      ref={layerRef}
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none invisible absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      <g data-bird-ink />
      <g data-bird>
        <BirdArt />
      </g>
    </svg>
  );
}
