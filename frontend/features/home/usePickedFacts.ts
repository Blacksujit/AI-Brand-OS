"use client";

import { useCallback, useMemo, useState } from "react";
import { fitSlots, parseSlots, type Slots } from "@/features/home/factDesk";
import { activePersonKey } from "@/features/people/activeKey";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import type { Fact } from "@/lib/vault/vault";

/** The facts picked for the next post. One per person, in this tab only. */
export const PICKED_FACTS_STORAGE_KEY = "plainspoke.pickedFacts";

function readPicked(key: string): Slots {
  try {
    return parseSlots(JSON.parse(tabStore()?.getItem(key) ?? "[]"));
  } catch {
    return [];
  }
}

function keepPicked(key: string, slots: Slots): void {
  try {
    if (slots.some((id) => id !== null)) tabStore()?.setItem(key, JSON.stringify(slots));
    else tabStore()?.removeItem(key);
  } catch {
    // Private mode or a full store: the picks just won't survive leaving the page.
  }
}

/** What lies on the sheet, kept in this tab so a trip to Facts and back loses nothing. Always fits the facts there are now. */
export function usePickedFacts(facts: readonly Fact[]): [Slots, (slots: Slots) => void, () => void] {
  const [key] = useState(() => activePersonKey(PICKED_FACTS_STORAGE_KEY));
  const [picked, setPicked] = useState<Slots>(() => readPicked(key));
  const slots = useMemo(() => fitSlots(picked, facts.map((fact) => fact.id)), [picked, facts]);
  const pick = useCallback(
    (next: Slots): void => {
      setPicked(next);
      keepPicked(key, next);
    },
    [key],
  );
  /** The editor has them now. The sheet keeps them, so nothing blinks while the page changes. */
  const forget = useCallback((): void => keepPicked(key, []), [key]);
  return [slots, pick, forget];
}
