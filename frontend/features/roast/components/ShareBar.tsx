"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface ShareBarProps {
  score: number;
  headline: string;
  url: string;
}

function shareText(score: number, headline: string): string {
  return `My post scored ${score}/100 on the Slop Score 🤖\n\n"${headline}"\n\nHow sloppy is yours?`;
}

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-[4px] border border-foreground px-5 py-3 text-sm font-bold transition-colors";
const SOLID = `${BUTTON} bg-foreground text-background hover:opacity-90`;
const OUTLINE = `${BUTTON} bg-transparent text-foreground hover:bg-[var(--paper-sheet)]`;

/** X, LinkedIn, native share and copy-link for a score card. Uses theme colours, so it follows `.theme-paper`. */
export function ShareBar({ score, headline, url }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const text = shareText(score, headline);
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const linkedInHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare(): Promise<void> {
    if (typeof navigator.share !== "function") return copy();
    try {
      await navigator.share({ title: "My Slop Score", text, url });
    } catch {
      // User cancelled the share sheet; nothing to do.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href={xHref} target="_blank" rel="noopener noreferrer" className={SOLID}>
        Post on X
      </a>
      <a href={linkedInHref} target="_blank" rel="noopener noreferrer" className={OUTLINE}>
        Share on LinkedIn
      </a>
      <button type="button" onClick={copy} className={OUTLINE}>
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <button type="button" onClick={nativeShare} className={`${OUTLINE} sm:hidden`}>
        <Share2 className="h-4 w-4" /> Share
      </button>
    </div>
  );
}
