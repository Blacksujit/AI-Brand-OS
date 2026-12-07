"use client";

import { useState } from "react";

/** The UPI ID as text with a Copy button, for buyers who type the payee in by hand. */
export function CopyUpiId({ upiId }: { upiId: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <code className="break-all border border-foreground px-2 py-1 font-mono text-sm">{upiId}</code>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-[44px] items-center px-2 text-sm font-bold underline underline-offset-4"
        aria-live="polite"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
