"use client";

import { useEffect } from "react";
import { syncAll, syncKey } from "@/lib/sync/client";
import { browserSyncDeps } from "@/features/sync/deps";
import { SAVED_EVENT } from "@/features/sync/notifySaved";

const RELOAD_GUARD_KEY = "plainspoke-sync-reloaded";
const RELOAD_MIN_GAP_MS = 60_000;
const SAVE_DEBOUNCE_MS = 2_000;

/** Reload only when sync rewrote local data, and at most once a minute, so a bad loop can never trap the page. */
function mayReload(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_MIN_GAP_MS) return false;
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
    return true;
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
      if (result.reload && mayReload()) window.location.reload();
    });

    const flush = (): void => {
      const keys = [...pending];
      pending.clear();
      for (const key of keys) void syncKey(deps, key).then((r) => { if (!r.signedIn) signedIn = false; });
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
