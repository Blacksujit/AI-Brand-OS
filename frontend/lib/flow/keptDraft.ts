import type { KeyValueStore } from "@/lib/flow/persist";
import { ROAST_LIMITS } from "@/lib/roast/schema";

/** The draft being typed on /home, before it is handed to the editor. One per person, in this tab only. */
export const HOME_DRAFT_STORAGE_KEY = "plainspoke.homeDraft";

/** "" when nothing was kept, or the browser refuses the read. */
export function readKeptDraft(store: KeyValueStore | null, key: string): string {
  try {
    return (store?.getItem(key) ?? "").slice(0, ROAST_LIMITS.postMax);
  } catch {
    return "";
  }
}

/** Blank text removes the copy. A browser that refuses the write still lets the person type. */
export function keepDraft(store: KeyValueStore | null, key: string, text: string): void {
  try {
    if (text.trim() === "") store?.removeItem(key);
    else store?.setItem(key, text);
  } catch {
    // Private mode or a full store: the draft just won't survive a reload.
  }
}
