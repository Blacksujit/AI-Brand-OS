import { notifySynced } from "@/features/sync/onSynced";
import type { SyncDeps } from "@/lib/sync/client";

/** The browser's fetch, localStorage and clock. DELETE uses keepalive so a reload right after removing a client cannot cancel it; PUT bodies can exceed the keepalive size limit. */
export function browserSyncDeps(): SyncDeps {
  return {
    fetch: (url, init) => fetch(url, { ...init, credentials: "same-origin", keepalive: init?.method === "DELETE" }),
    storage: window.localStorage,
    now: () => Date.now(),
    onWritten: notifySynced,
  };
}
