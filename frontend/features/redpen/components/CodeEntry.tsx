"use client";

import { useEffect, useRef, useState } from "react";
import { checkAccessCode } from "@/features/auth/account";
import { saveAccessCode } from "@/features/offer/accessCode";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { TEXT_BUTTON } from "@/features/redpen/styles";

interface CodeEntryProps {
  /** Called with a code the server accepted, after it is saved in this browser. */
  onAccepted: (code: string) => void;
}

/** "Have an access code?" on the first screen: the receipt sends buyers here, so Pro starts before they write anything. */
export function CodeEntry({ onAccepted }: CodeEntryProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef<HTMLParagraphElement>(null);

  // The control that had focus is gone after each change, so focus moves to what replaced it.
  useEffect(() => {
    if (open) formRef.current?.querySelector("input")?.focus();
  }, [open]);
  // On a phone the button and the refusal sit under the fold (or the keyboard) after Enter.
  useEffect(() => {
    if (open) formRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, error]);
  useEffect(() => {
    if (started) startedRef.current?.focus();
  }, [started]);

  async function submit(code: string): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await checkAccessCode(fetch, code);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    saveAccessCode(code);
    onAccepted(code);
    setStarted(result.message);
  }

  if (started) {
    return (
      <p
        ref={startedRef}
        role="status"
        tabIndex={-1}
        className="mt-5 max-w-[52ch] border-l-4 border-foreground pl-4 font-semibold text-foreground focus:outline-none"
      >
        {started}
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${TEXT_BUTTON} mt-3`}>
        {REDPEN_COPY.codeLabel}
      </button>
    );
  }

  return (
    <div ref={formRef} className="mt-5 max-w-xl">
      <AccessCodeForm id="start-access-code" initialCode="" onUseCode={(code) => void submit(code)} busy={busy} />
      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted-foreground">
        {busy ? REDPEN_COPY.codeChecking : ""}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-[var(--pen)]">
          {error}
        </p>
      )}
    </div>
  );
}
