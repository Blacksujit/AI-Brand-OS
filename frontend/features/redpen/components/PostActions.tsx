"use client";

import { Check, Copy } from "lucide-react";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { LARGE_OUTLINE_BUTTON, LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { linkedInComposeUrl, usePostCopy } from "@/features/redpen/usePostCopy";

/** Under a post in the Monday brief: open LinkedIn with the text (and copy it), or copy only. */
export function PostActions({ text }: { text: string }) {
  const { copied, copy } = usePostCopy(text);
  const empty = text.trim().length === 0;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={empty ? undefined : linkedInComposeUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={empty}
          onClick={() => void copy()}
          className={`${LARGE_SOLID_BUTTON} ${empty ? "pointer-events-none opacity-60" : ""}`}
        >
          {REDPEN_COPY.postButton}
        </a>
        <button type="button" onClick={() => void copy()} disabled={empty} className={`${LARGE_OUTLINE_BUTTON} gap-2`}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? REDPEN_COPY.copied : REDPEN_COPY.copyButton}
        </button>
      </div>
      <p role="status" className="mt-3 text-base text-muted-foreground">
        {REDPEN_COPY.postNote}
      </p>
    </div>
  );
}
