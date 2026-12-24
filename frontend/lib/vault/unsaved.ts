import type { KeyValueStore } from "@/lib/flow/persist";
import { VAULT_LIMITS } from "@/lib/vault/vault";

/** Fact text typed but not saved yet, by fact id. One per person, in this tab only. */
export const UNSAVED_FACTS_STORAGE_KEY = "plainspoke.unsavedFacts";
/** The id for a fact that doesn't exist yet. */
export const NEW_FACT = "new";

function readAll(store: KeyValueStore, key: string): Map<string, string> {
  const raw: unknown = JSON.parse(store.getItem(key) ?? "{}");
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return new Map();
  return new Map(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/** "" when nothing was kept, or the browser refuses the read. */
export function readUnsaved(store: KeyValueStore | null, key: string, id: string): string {
  try {
    return store ? (readAll(store, key).get(id) ?? "").slice(0, VAULT_LIMITS.textMax) : "";
  } catch {
    return "";
  }
}

/** Blank text removes the copy. A browser that refuses the write still lets the person type. */
export function keepUnsaved(store: KeyValueStore | null, key: string, id: string, text: string): void {
  if (!store) return;
  let all = new Map<string, string>();
  try {
    all = readAll(store, key);
  } catch {
    // Damaged: start over.
  }
  if (text.trim() === "") all.delete(id);
  else all.set(id, text);
  try {
    if (all.size === 0) store.removeItem(key);
    else store.setItem(key, JSON.stringify(Object.fromEntries(all)));
  } catch {
    // Private mode or a full store: the text just won't survive a reload.
  }
}
