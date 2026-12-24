/** Sync rewrote stored data without reloading the page. No key in the detail: any key may have changed. */
export const SYNCED_EVENT = "plainspoke:synced";

export function notifySynced(key?: string): void {
  window.dispatchEvent(new CustomEvent(SYNCED_EVENT, { detail: { key } }));
}

/**
 * Calls `reread` when sync or another tab rewrote `key`. A hook that kept its old copy would save that copy on the
 * next edit and delete what the other device added. Returns the function that stops listening.
 */
export function onSynced(key: string, reread: () => void, target: EventTarget = window): () => void {
  const synced = (event: Event): void => {
    const changed = (event as CustomEvent<{ key?: string } | null>).detail?.key;
    if (changed === undefined || changed === key) reread();
  };
  // The browser sends this one to the other tabs only; a null key means everything was cleared.
  const otherTab = (event: Event): void => {
    const changed = (event as StorageEvent).key;
    if (changed === null || changed === key) reread();
  };
  target.addEventListener(SYNCED_EVENT, synced);
  target.addEventListener("storage", otherTab);
  return () => {
    target.removeEventListener(SYNCED_EVENT, synced);
    target.removeEventListener("storage", otherTab);
  };
}
