"use client";

import { useState } from "react";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";

type CopyStatus = "idle" | "copied" | "failed";

/** The UPI ID as text with a Copy button, for buyers who type the payee in by hand. */
export function CopyUpiId({ upiId }: { upiId: string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(upiId);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <span className="mt-2 flex flex-wrap items-center gap-3">
      <code className="flex min-h-[44px] select-all items-center break-all font-mono text-base font-bold">{upiId}</code>
      <button
        type="button"
        onClick={copy}
        className={OUTLINE_BUTTON}
      >
        {status === "copied" ? "Copied" : "Copy UPI ID"}
      </button>
      <span role="status" className={status === "failed" ? "basis-full text-base" : "sr-only"}>
        {status === "failed" ? "Your browser blocked copying. Select the ID and copy it by hand." : status === "copied" ? "Copied" : ""}
      </span>
    </span>
  );
}
