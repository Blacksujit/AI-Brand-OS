"use client";

import { useEffect, useState, type Dispatch } from "react";
import { FLOW_STORAGE_KEY, restoreFlow, saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import { activePersonKey } from "@/features/people/activeKey";
import type { FlowAction, FlowState } from "@/lib/flow/types";

/** The tab's own store; null where the browser refuses it (some private modes throw on access). */
export function tabStore(): KeyValueStore | null {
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
  // Picked once: switching person reloads the page.
  const [key] = useState(() => (typeof window === "undefined" ? FLOW_STORAGE_KEY : activePersonKey(FLOW_STORAGE_KEY)));
  const { post, roastedPost, roast, questions, answers, rewrite, step, questionIndex, signIn, markOnLoad } = state;

  useEffect(() => {
    const store = tabStore();
    const saved = store ? restoreFlow(store, key) : null;
    if (saved) dispatch({ type: "restored", saved });
    setReady(true);
  }, [dispatch, key]);

  useEffect(() => {
    const store = ready ? tabStore() : null;
    if (store) saveFlow(store, state, key);
    // Only the saved fields: busy, error and the Pro panel changing write nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, post, roastedPost, roast, questions, answers, rewrite, step, questionIndex, signIn, markOnLoad]);

  return ready;
}
