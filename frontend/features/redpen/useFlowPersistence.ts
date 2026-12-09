"use client";

import { useEffect, useState, type Dispatch } from "react";
import { restoreFlow, saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import type { FlowAction, FlowState } from "@/lib/flow/types";

/** The tab's own store; null where the browser refuses it (some private modes throw on access). */
function tabStore(): KeyValueStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Keeps the flow's work in this tab (spec 007 plan ADR-003): read back once after load, saved after each change.
 * Returns true once the read is done; nothing is saved before it, so the empty first render never wipes the saved work.
 */
export function useFlowPersistence(state: FlowState, dispatch: Dispatch<FlowAction>): boolean {
  const [ready, setReady] = useState(false);
  const { post, roastedPost, roast, questions, answers, rewrite, step, questionIndex } = state;

  useEffect(() => {
    const store = tabStore();
    const saved = store ? restoreFlow(store) : null;
    if (saved) dispatch({ type: "restored", saved });
    setReady(true);
  }, [dispatch]);

  useEffect(() => {
    const store = ready ? tabStore() : null;
    if (store) saveFlow(store, state);
    // Only the saved fields: busy, error and the Pro panel changing write nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, post, roastedPost, roast, questions, answers, rewrite, step, questionIndex]);

  return ready;
}
