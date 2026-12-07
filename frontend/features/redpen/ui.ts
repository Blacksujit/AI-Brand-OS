"use client";

import { useEffect, useState, type RefObject } from "react";

/** Scrolls to a part that just appeared; jumps instead when the visitor asked for less motion. */
export function scrollToRef(ref: RefObject<HTMLElement | null>): void {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior, block: "start" }));
}

/** Cycles through `lines` while `active` is true; empty string otherwise. */
export function useLoadingLine(active: boolean, lines: readonly string[], intervalMs: number): string {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    setIndex(0);
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % lines.length), intervalMs);
    return () => window.clearInterval(timer);
  }, [active, lines, intervalMs]);
  return active ? (lines[index] ?? "") : "";
}
