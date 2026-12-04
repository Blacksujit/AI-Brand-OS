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
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition hover:scale-[1.04] active:scale-95";

/** X, LinkedIn, native share and copy-link for a score card. */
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
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a href={xHref} target="_blank" rel="noopener noreferrer" className={`${BUTTON} bg-[#F3F0EE] text-[#141413]`}>
        Post on X
      </a>
      <a href={linkedInHref} target="_blank" rel="noopener noreferrer" className={`${BUTTON} bg-[#0A66C2] text-white`}>
        Share on LinkedIn
      </a>
      <button type="button" onClick={copy} className={`${BUTTON} border border-white/25 text-[#F3F0EE]`}>
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <button type="button" onClick={nativeShare} className={`${BUTTON} border border-white/25 text-[#F3F0EE] sm:hidden`}>
        <Share2 className="h-4 w-4" /> Share
      </button>
    </div>
  );
}
