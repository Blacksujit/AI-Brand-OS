"use client";

import { useState, type FormEvent } from "react";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { BOX_INPUT, LINE_INPUT, OUTLINE_BUTTON } from "@/features/redpen/styles";

interface AccessCodeFormProps {
  id: string;
  label?: string;
  initialCode: string;
  /** Retries the rewrite with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
  /** Draw the field as a box instead of a rule (the free-posts-used screen, spec 038 canvas row 17). */
  boxed?: boolean;
}

/** The field for the Pro access code we email after payment. Part of the Paywall. */
export function AccessCodeForm({ id, label = REDPEN_COPY.codeLabel, initialCode, onUseCode, busy, boxed = false }: AccessCodeFormProps) {
  const [code, setCode] = useState(initialCode);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = code.trim();
    if (trimmed) onUseCode(trimmed);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor={id} className="text-base text-muted-foreground">
          {label}
        </label>
        <input
          id={id}
          type="text"
          value={code}
          maxLength={64}
          autoComplete="off"
          onChange={(event) => setCode(event.target.value)}
          className={`${boxed ? BOX_INPUT : LINE_INPUT} mt-1 font-mono`}
        />
      </div>
      <button type="submit" disabled={busy || code.trim().length === 0} className={OUTLINE_BUTTON}>
        {REDPEN_COPY.codeButton}
      </button>
    </form>
  );
}
