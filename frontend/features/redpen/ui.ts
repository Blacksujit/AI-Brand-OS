"use client";

import { useEffect, useState, type RefObject } from "react";

/** Shared red-pen class names (DESIGN.md "Components"). Controls are 44px tall on phones (spec 005 FR-005). */
export const SOLID_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-foreground bg-foreground px-7 py-3 font-bold text-background transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60";
export const OUTLINE_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-foreground bg-transparent px-5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-[var(--sheet)] active:bg-[var(--hairline)] disabled:opacity-60";
export const CHIP_BUTTON =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-muted-foreground px-3 py-1.5 text-sm text-foreground transition-colors hover:border-[var(--pen)] hover:text-[var(--pen)] active:bg-[var(--hairline)] disabled:opacity-50 sm:min-h-[36px]";
/** A link inside a sentence. */
export const TEXT_LINK = "text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground active:text-foreground";
/** The same look standing on its own, so it needs a full tap target. */
export const TEXT_BUTTON = `${TEXT_LINK} inline-flex min-h-[44px] items-center disabled:opacity-60 sm:min-h-[28px]`;
/** A small label on the page, not a mark on the post: never red. */
export const LABEL = "rounded-[4px] border border-foreground px-2 py-0.5 text-sm font-bold text-foreground";
/** One-line answer on a rule. Pencil, not hairline: the rule is the field's only edge. */
export const LINE_INPUT =
  "block min-h-[44px] w-full border-0 border-b border-muted-foreground bg-transparent px-0 py-2 text-foreground placeholder:text-muted-foreground focus:border-foreground";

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
