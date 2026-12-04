"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/ui";

interface PaywallProps {
  initialCode: string;
  /** Retries the rewrite with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
}

/** Shown on a 402: link to the packs, plus a place to paste the access code a pack comes with. */
export function Paywall({ initialCode, onUseCode, busy }: PaywallProps) {
  const [code, setCode] = useState(initialCode);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = code.trim();
    if (trimmed) onUseCode(trimmed);
  }

  return (
    <div role="alert" className="max-w-2xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
      <h3 className="text-2xl font-extrabold text-foreground">{REDPEN_COPY.paywallTitle}</h3>
      <p className="mt-2 text-muted-foreground">{REDPEN_COPY.paywallBody}</p>
      <Link href="/pricing" className={`${SOLID_BUTTON} mt-5`}>
        {REDPEN_COPY.paywallLink}
      </Link>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="fix-access-code" className="text-sm text-muted-foreground">
            {REDPEN_COPY.codeLabel}
          </label>
          <input
            id="fix-access-code"
            type="text"
            value={code}
            maxLength={64}
            autoComplete="off"
            onChange={(event) => setCode(event.target.value)}
            className="mt-1 block w-full border-0 border-b border-[var(--paper-rule)] bg-transparent px-0 py-2 font-mono text-foreground focus:border-foreground focus:outline-none focus:ring-0"
          />
        </div>
        <button type="submit" disabled={busy || code.trim().length === 0} className={OUTLINE_BUTTON}>
          {REDPEN_COPY.codeButton}
        </button>
      </form>
    </div>
  );
}
