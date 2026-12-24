import type { FlowStep } from "./types";

/**
 * How a step change is written to the browser history (spec 007 plan ADR-002): one entry per step and per question, on
 * the same URL, so Back goes one step back. Pure, so the rules are tested without a browser.
 */

/** The flow's part of `history.state`. */
export interface HistoryEntry {
  step: FlowStep;
  q: number;
}

export type HistoryWrite = "none" | "push" | "replace";

export interface HistoryWriteInput {
  /** The entry the browser is on now, or null if the flow never wrote it (first visit, a link from another page). */
  current: HistoryEntry | null;
  /** Where the flow is. */
  wanted: HistoryEntry;
  /**
   * The first write after the page loaded and the tab's work was read back. The entry the browser is on then is the
   * one being looked at, never a step to go back to, so it is replaced.
   */
  first: boolean;
  /** The change came from Back or Forward: the browser already moved, so only a step clamped by the flow is fixed. */
  fromPop: boolean;
}

export function historyWrite({ current, wanted, first, fromPop }: HistoryWriteInput): HistoryWrite {
  if (current !== null && current.step === wanted.step && current.q === wanted.q) return "none";
  return first || fromPop || current === null ? "replace" : "push";
}

const STEPS: readonly FlowStep[] = ["home", "draft", "marked", "question", "post", "after"];

/** Reads the flow's entry out of `history.state`, which other code (the Next router) also writes to. */
export function readHistoryEntry(state: unknown, key: string): HistoryEntry | null {
  if (typeof state !== "object" || state === null) return null;
  const entry = (state as Record<string, unknown>)[key];
  if (typeof entry !== "object" || entry === null) return null;
  const { step, q } = entry as Record<string, unknown>;
  if (typeof step !== "string" || !STEPS.includes(step as FlowStep)) return null;
  if (typeof q !== "number" || !Number.isInteger(q) || q < 0) return null;
  return { step: step as FlowStep, q };
}
