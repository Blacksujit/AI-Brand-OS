"use client";

import { useCallback, useState } from "react";
import { activePersonKey } from "@/features/people/activeKey";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { HOME_DRAFT_STORAGE_KEY, keepDraft, readKeptDraft } from "@/lib/flow/keptDraft";

/**
 * The text in /home's draft box, kept in this tab. On a new device the first sync reloads the page (SyncMount), often
 * while someone is typing, and may bring back SecondVisit where FirstRun was: both read the same copy.
 * Browser only: HomeWorkspace mounts these boxes after its first client read, never on the server.
 */
export function useKeptDraft(): [string, (text: string) => void, () => void] {
  const [key] = useState(() => activePersonKey(HOME_DRAFT_STORAGE_KEY));
  const [post, setPost] = useState(() => readKeptDraft(tabStore(), key));
  const edit = useCallback(
    (text: string): void => {
      setPost(text);
      keepDraft(tabStore(), key, text);
    },
    [key],
  );
  /** The editor has it now. The box keeps its text, so nothing blinks while the page changes. */
  const forget = useCallback((): void => keepDraft(tabStore(), key, ""), [key]);
  return [post, edit, forget];
}
