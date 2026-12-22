"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Focuses the new screen's heading and scrolls up when `screen` changes without the flow's step changing, which is all
 * useStepHistory watches. Not on the first render.
 */
export function useHeadingFocus(screen: boolean, headingRef: RefObject<HTMLHeadingElement | null>): void {
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [screen, headingRef]);
}
