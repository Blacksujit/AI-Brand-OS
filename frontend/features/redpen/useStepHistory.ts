"use client";

import { useEffect, useRef, useState, type Dispatch, type RefObject } from "react";
import { historyWrite, readHistoryEntry, type HistoryEntry } from "@/lib/flow/history";
import type { FlowAction, FlowStep } from "@/lib/flow/types";

/** The flow's key in `history.state`; the Next router keeps its own keys beside it. */
const HISTORY_KEY = "plainspoke";

export interface StepHistoryInput {
  step: FlowStep;
  questionIndex: number;
  dispatch: Dispatch<FlowAction>;
  /** False until the tab's saved work was read back, so a reload doesn't stack Home on top of the restored step. */
  ready: boolean;
  /** The current step's single `h1` (`tabIndex={-1}`), focused on each move so screen readers hear the new step. */
  headingRef: RefObject<HTMLHeadingElement | null>;
}

/**
 * Back and Forward move between the flow's steps (spec 007 plan ADR-002): each step and each question gets a history
 * entry on the same URL, and `popstate` sends the flow there (`goTo`, clamped to a step whose data is there). On every
 * move the new step's heading takes focus and the page goes to the top.
 */
export function useStepHistory({ step, questionIndex, dispatch, ready, headingRef }: StepHistoryInput): void {
  const first = useRef(true);
  const fromPop = useRef(false);
  const shown = useRef<HistoryEntry | null>(null);
  // Bumped on each Back or Forward, so the history is corrected even when the flow clamped the step to where it was.
  const [pops, setPops] = useState(0);

  useEffect(() => {
    function onPop(event: PopStateEvent): void {
      const entry = readHistoryEntry(event.state, HISTORY_KEY);
      if (!entry) return;
      fromPop.current = true;
      dispatch({ type: "goTo", step: entry.step, questionIndex: entry.q });
      setPops((count) => count + 1);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [dispatch]);

  useEffect(() => {
    if (!ready) return;
    const wanted: HistoryEntry = { step, q: questionIndex };
    const state: unknown = window.history.state;
    const write = historyWrite({
      current: readHistoryEntry(state, HISTORY_KEY),
      wanted,
      first: first.current,
      fromPop: fromPop.current,
    });
    first.current = false;
    fromPop.current = false;
    if (write !== "none") {
      // Keeps the router's keys: Next 14.2 restores its tree from them on Back.
      const data = { ...(typeof state === "object" && state !== null ? state : {}), [HISTORY_KEY]: wanted };
      if (write === "push") window.history.pushState(data, "");
      else window.history.replaceState(data, "");
    }
    const previous = shown.current;
    shown.current = wanted;
    // Not on load: the visitor didn't move, and focus stays where the browser put it.
    if (previous === null || (previous.step === wanted.step && previous.q === wanted.q)) return;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [ready, step, questionIndex, pops, headingRef]);
}
