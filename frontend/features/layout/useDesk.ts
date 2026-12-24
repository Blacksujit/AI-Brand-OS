"use client";

import { useSyncExternalStore } from "react";

/** The `desk` screen in tailwind.config.ts. test: features/layout/desk.test.ts keeps the two equal. */
export const DESK_QUERY = "(min-width: 1200px)";

function subscribe(changed: () => void): () => void {
  const query = window.matchMedia(DESK_QUERY);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

/** True where a journey screen has room for a second column. Only for what moves to another place; sizes use `desk:`. */
export function useDesk(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESK_QUERY).matches, () => false);
}
