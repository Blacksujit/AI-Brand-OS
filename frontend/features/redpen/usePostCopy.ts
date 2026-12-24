"use client";

import { useState } from "react";

/** LinkedIn's compose box, prefilled. LinkedIn sometimes drops the text, so the click that opens it should also copy it. */
export function linkedInComposeUrl(text: string): string {
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
}

/** Copies the post; `copied` stays true for two seconds, for the button's words. */
export function usePostCopy(text: string): { copied: boolean; copy: () => Promise<void> } {
  const [copied, setCopied] = useState(false);
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return { copied, copy };
}
