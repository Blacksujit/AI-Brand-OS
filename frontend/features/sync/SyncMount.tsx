"use client";

import { useEffect } from "react";
import { readActivePersonId } from "@/lib/people/people";
import { syncAll, syncKey } from "@/lib/sync/client";
import { mayReload } from "@/lib/sync/reloadGuard";
import { browserSyncDeps } from "@/features/sync/deps";
import { SAVED_EVENT } from "@/features/sync/notifySaved";
import { notifySynced } from "@/features/sync/onSynced";

const SAVE_DEBOUNCE_MS = 2_000;

/** Reload only when sync rewrote local data (guarded per person, see lib/sync/reloadGuard). */
function reloadAllowed(): boolean {
  try {
    return mayReload(window.sessionStorage, readActivePersonId(window.localStorage), Date.now());
  } catch {
    return false;
  }
}

/** Renders nothing. Signed in: pulls once per load, then pushes 2 s after each save. Signed out: does nothing (spec 034 section 9). */
export function SyncMount(): null {
  useEffect(() => {
    const deps = browserSyncDeps();
    let signedIn = true;
    const pending = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    void syncAll(deps).then((result) => {
      signedIn = result.signedIn;
      if (!result.reload) return;
      if (reloadAllowed()) window.location.reload();
      else notifySynced();
    });

    const flush = (): void => {
      const keys = [...pending];
      pending.clear();
      for (const key of keys) void syncKey(deps, key).then((r) => {
        if (!r.signedIn) signedIn = false;
        // A merge with another device: the page has to show it, or its next save would drop those facts.
        if (r.reload) notifySynced(key);
      });
    };
    const onSaved = (event: Event): void => {
      const key = (event as CustomEvent<{ key?: unknown }>).detail?.key;
      if (!signedIn || typeof key !== "string") return;
      pending.add(key);
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DEBOUNCE_MS);
    };
    window.addEventListener(SAVED_EVENT, onSaved);
    return () => {
      window.removeEventListener(SAVED_EVENT, onSaved);
      clearTimeout(timer);
    };
  }, []);
  return null;
}
