import type { KeyValueStorage } from "@/lib/storage/local";

const GUARD_PREFIX = "plainspoke-sync-reloaded:";
export const RELOAD_MIN_GAP_MS = 60_000;

/**
 * May sync reload the page to show data it just wrote? At most once a minute per person, so a bad loop can never
 * trap the page (a reload never changes the active person). Per person because switching to a client is what pulls
 * her data, and that must show even right after an earlier sync reload.
 */
export function mayReload(storage: KeyValueStorage, person: string, now: number): boolean {
  try {
    const key = `${GUARD_PREFIX}${person}`;
    const last = Number(storage.getItem(key) ?? 0);
    if (now - last < RELOAD_MIN_GAP_MS) return false;
    storage.setItem(key, String(now));
    return true;
  } catch {
    return false;
  }
}
