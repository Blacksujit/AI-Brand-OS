"use client";

import { useEffect, useState } from "react";

/** When a wait starts saying it is slow (spec 007 FR-003). */
export const SLOW_AFTER_MS = 8000;

/** True once `active` has stayed true for `ms`; false again as soon as it ends, and from zero on the next wait. */
export function useSlowAfter(active: boolean, ms: number = SLOW_AFTER_MS): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!active) return;
    const timer = window.setTimeout(() => setSlow(true), ms);
    return () => window.clearTimeout(timer);
  }, [active, ms]);
  return active && slow;
}
