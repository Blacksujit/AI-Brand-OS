"use client";

import { useEffect, useRef, useState } from "react";
import { checkAccessCode } from "@/features/auth/account";
import { saveAccessCode } from "@/features/offer/accessCode";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { TEXT_BUTTON } from "@/features/redpen/styles";

interface CodeEntryProps {
  /**
   * Called with a code the server accepted, after it is saved in this browser. `onScreen` is false when the person
   * left this screen during the check: keep the code, but start nothing they no longer asked for.
   */
  onAccepted: (code: string, onScreen: boolean) => void;
  /** The words that open the field. The default is what the receipt tells buyers to look for on /try, so keep it there. */
  label?: string;
  fieldLabel?: string;
  /** The look of the words that open the field. */
  linkClass?: string;
}

/** "Have an access code?" on the first screen, where the receipt sends buyers, and on the sign-in screen. */
export function CodeEntry({ onAccepted, label = REDPEN_COPY.codeLabel, fieldLabel, linkClass = TEXT_BUTTON }: CodeEntryProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef<HTMLParagraphElement>(null);
  const onScreen = useRef(true);

  useEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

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
    onAccepted(code, onScreen.current);
    setStarted(result.message);
  }

  if (started) {
    return (
      <p
        ref={startedRef}
        role="status"
        tabIndex={-1}
        className="mt-2 max-w-[52ch] border-l-4 border-foreground pl-4 font-semibold text-foreground focus:outline-none"
      >
        {started}
      </p>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={linkClass}>
        {label}
      </button>
    );
  }

  return (
    <div ref={formRef} className="mt-2 w-full">
      <div className="max-w-xl">
        <AccessCodeForm id="start-access-code" label={fieldLabel} initialCode="" onUseCode={(code) => void submit(code)} busy={busy} />
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 text-base text-muted-foreground">
        {busy ? REDPEN_COPY.codeChecking : ""}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-base text-[var(--pen)]">
          {error}
        </p>
      )}
    </div>
  );
}
