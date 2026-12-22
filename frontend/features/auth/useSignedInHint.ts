"use client";

import { useEffect, useState } from "react";
import { looksSignedIn } from "@/lib/auth/sessionHint";

/**
 * Whether this browser holds a session cookie; null until read. Read after mount, so the server render (which can't
 * see it in a shared header) never disagrees with the first paint. A display hint, not proof of a session.
 */
export function useSignedInHint(): boolean | null {
  const [hint, setHint] = useState<boolean | null>(null);
  useEffect(() => setHint(looksSignedIn(document.cookie)), []);
  return hint;
}
