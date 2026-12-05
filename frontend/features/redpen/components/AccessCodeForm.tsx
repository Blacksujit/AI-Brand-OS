"use client";

import { useState, type FormEvent } from "react";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON } from "@/features/redpen/ui";

interface AccessCodeFormProps {
  id: string;
  initialCode: string;
  /** Retries the rewrite with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
}

/** The field for the Pro access code we email after payment. Used by the Paywall and under the locked channel cards. */
export function AccessCodeForm({ id, initialCode, onUseCode, busy }: AccessCodeFormProps) {
  const [code, setCode] = useState(initialCode);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = code.trim();
    if (trimmed) onUseCode(trimmed);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor={id} className="text-sm text-muted-foreground">
          {REDPEN_COPY.codeLabel}
        </label>
        <input
          id={id}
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
  );
}
