"use client";

import { useCallback, useState } from "react";
import { activePersonKey } from "@/features/people/activeKey";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { keepUnsaved, readUnsaved, UNSAVED_FACTS_STORAGE_KEY } from "@/lib/vault/unsaved";

/**
 * Fact text being typed, kept in this tab: the first sync on a new device reloads the page (SyncMount), often while
 * someone is typing. Returns what was kept when this mounted ("" for nothing), and the function that keeps text; blank forgets it.
 */
export function useUnsavedFact(id: string): [string, (text: string) => void] {
  const [key] = useState(() => activePersonKey(UNSAVED_FACTS_STORAGE_KEY));
  const [kept] = useState(() => readUnsaved(tabStore(), key, id));
  const keep = useCallback((text: string): void => keepUnsaved(tabStore(), key, id, text), [key, id]);
  return [kept, keep];
}
