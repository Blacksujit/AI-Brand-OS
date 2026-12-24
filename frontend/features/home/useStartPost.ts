"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { handOffDraft } from "@/features/home/handoff";
import { replacedBy } from "@/features/home/waitingDraft";
import { activePersonKey } from "@/features/people/activeKey";
import { tabStore } from "@/features/redpen/useFlowPersistence";
import { FLOW_STORAGE_KEY } from "@/lib/flow/persist";

/** Why pressing the button didn't leave the page. */
export type StartStop = { kind: "notKept" } | { kind: "halfDone"; start: string };

interface StartPost {
  stop: StartStop | null;
  /** Hands the text to the editor. A post half done there is only replaced when `replace` says so. */
  start: (replace?: boolean) => void;
}

/** Starting a post from a box, for every screen that has one. `onGone` runs once the editor has the text. */
export function useStartPost(text: string, onGone: () => void): StartPost {
  const [stopped, setStopped] = useState<{ text: string; stop: StartStop } | null>(null);
  const router = useRouter();

  function start(replace = false): void {
    const store = tabStore();
    const key = activePersonKey(FLOW_STORAGE_KEY);
    const half = replace ? null : replacedBy(store, key, text);
    if (half !== null) {
      setStopped({ text, stop: { kind: "halfDone", start: half } });
      return;
    }
    if (store && handOffDraft(store, text, key)) {
      onGone();
      router.push("/try");
      return;
    }
    setStopped({ text, stop: { kind: "notKept" } });
  }

  // Said about that text only; an edit takes it away.
  return { stop: stopped?.text === text ? stopped.stop : null, start };
}
