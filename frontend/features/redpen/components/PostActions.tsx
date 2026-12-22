"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/styles";

interface PostActionsProps {
  text: string;
  /** The step screen's primary button (52px) and wording. */
  large?: boolean;
  /** Why the text can't be posted yet. Set: the post button is off and this shows beside it. Copy always works. */
  held?: string;
}

/** Off, and readable as off: an outline in pencil, never a faded filled button. */
const HELD_BUTTON =
  "inline-flex min-h-[52px] cursor-not-allowed items-center justify-center rounded-[4px] border border-muted-foreground bg-transparent px-8 py-3 text-lg font-bold text-muted-foreground";

/** LinkedIn's compose box, prefilled. LinkedIn sometimes drops the text, so the click also copies it. */
function linkedInComposeUrl(text: string): string {
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
}

/** Day 1 posting: open LinkedIn with the text (and copy it), or copy only. Direct posting comes with the LinkedIn app. */
export function PostActions({ text, large = false, held }: PostActionsProps) {
  const [copied, setCopied] = useState(false);
  const empty = text.trim().length === 0;
  const label = large ? STEP_COPY.post.postOn : REDPEN_COPY.postButton;

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {held ? (
          // aria-disabled, not disabled: a keyboard or screen reader can still reach it and hear why.
          <button type="button" aria-disabled="true" aria-describedby="post-held" className={HELD_BUTTON}>
            {label}
          </button>
        ) : (
          <a
            href={empty ? undefined : linkedInComposeUrl(text)}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={empty}
            onClick={() => void copy()}
            className={`${large ? LARGE_SOLID_BUTTON : `${SOLID_BUTTON} text-lg`} ${empty ? "pointer-events-none opacity-60" : ""}`}
          >
            {label}
          </a>
        )}
        <button type="button" onClick={() => void copy()} disabled={empty} className={OUTLINE_BUTTON}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? REDPEN_COPY.copied : REDPEN_COPY.copyButton}
        </button>
      </div>
      <p id="post-held" role="status" className={`mt-3 text-sm ${held ? "font-bold text-foreground" : "text-muted-foreground"}`}>
        {held ?? REDPEN_COPY.postNote}
      </p>
    </div>
  );
}
