import { FLOW_STORAGE_KEY, restoreFlow, saveFlow, type KeyValueStore } from "@/lib/flow/persist";
import { INITIAL_FLOW_STATE } from "@/lib/flow/reducer";

/**
 * Puts a draft typed on /home into the editor's saved flow, at the draft step with the text filled (spec 036 S4).
 * /try restores it on load and marks it once, so nobody presses twice for the same thing (spec 038). The draft never
 * goes in the URL.
 * Returns false when nothing was kept (empty text, or the browser refused the write), so the page can say so instead
 * of sending the person to an empty editor.
 */
export function handOffDraft(store: KeyValueStore, post: string, key: string = FLOW_STORAGE_KEY): boolean {
  if (post.trim() === "") return false;
  saveFlow(store, { ...INITIAL_FLOW_STATE, step: "draft", post, markOnLoad: true }, key);
  const saved = restoreFlow(store, key);
  return saved?.step === "draft" && saved.post === post;
}
