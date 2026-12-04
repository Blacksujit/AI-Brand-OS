"use client";

import { useEffect, useState } from "react";

/** Shared red-pen class names (DESIGN.md "Components"). */
export const SOLID_BUTTON =
  "inline-flex items-center justify-center rounded-[4px] border border-foreground bg-foreground px-7 py-3 font-bold text-background transition-opacity hover:opacity-90 disabled:opacity-60";
export const OUTLINE_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[4px] border border-foreground bg-transparent px-5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-[var(--paper-sheet)] disabled:opacity-60";
export const CHIP_BUTTON =
  "rounded-[4px] border border-muted-foreground px-3 py-1.5 text-sm text-foreground transition-colors hover:border-[var(--pen-red)] hover:text-[var(--pen-red)] disabled:opacity-50";
export const TEXT_LINK = "text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground";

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
