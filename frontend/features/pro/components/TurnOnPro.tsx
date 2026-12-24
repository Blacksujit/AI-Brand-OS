"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { writeHref } from "@/features/auth/headerItems";
import { useSignedInHint } from "@/features/auth/useSignedInHint";
import { loadAccessCode, saveAccessCode } from "@/features/offer/accessCode";
import { TURN_ON_COPY as copy } from "@/features/pro/copy";
import { afterSavedKey, turnOnPro, type KeyProblem } from "@/features/pro/turnOnPro";
import { INK_ALERT, LARGE_SOLID_BUTTON, LINE_INPUT, OUTLINE_BUTTON, PAGE_HEADING_SIZE, STEP_COLUMN, STEP_HEADING, TEXT_BUTTON } from "@/features/redpen/styles";

type View =
  /** Reading the key this browser already has, if any. */
  | { step: "saved" }
  | { step: "form" }
  | { step: "on"; line: string; justNow: boolean };

const HEADING = `font-display uppercase ${STEP_HEADING} ${PAGE_HEADING_SIZE}`;

/** The page a buyer opens after paying: paste the key, Pro is on, write (spec 037). Works signed in or out. */
export function TurnOnPro() {
  const signedIn = useSignedInHint();
  const [view, setView] = useState<View>({ step: "form" });
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<KeyProblem | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    const saved = loadAccessCode().trim();
    if (!saved) return;
    let current = true;
    setView({ step: "saved" });
    void turnOnPro(fetch, saved).then((result) => {
      if (!current) return;
      if (result.on) {
        setView({ step: "on", line: result.line, justNow: false });
        return;
      }
      const start = afterSavedKey(saved, result);
      setKey(start.key);
      setProblem(start.problem);
      setView({ step: "form" });
    });
    return () => {
      current = false;
    };
  }, []);

  // The control that had focus is gone after these changes, so focus moves to what replaced it.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (view.step === "form" ? inputRef : headingRef).current?.focus();
  }, [view]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const typed = key.trim();
    if (busy) return;
    if (!typed) {
      setProblem({ message: copy.needKey, badKey: true, payAgain: false });
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    const result = await turnOnPro(fetch, typed);
    setBusy(false);
    if (!result.on) {
      setProblem(result);
      return;
    }
    saveAccessCode(typed);
    // Every other page reads the key from storage, so "Pro is on" would be false if the browser refused to keep it.
    if (loadAccessCode() !== typed) {
      setProblem({ message: copy.notSaved, badKey: false, payAgain: false });
      return;
    }
    moveFocus.current = true;
    setView({ step: "on", line: result.line, justNow: true });
  }

  function useDifferentKey(): void {
    setKey("");
    setProblem(null);
    moveFocus.current = true;
    setView({ step: "form" });
  }

  if (view.step === "on") {
    return (
      <div className={STEP_COLUMN}>
        <h1 ref={headingRef} tabIndex={-1} className={HEADING}>
          {copy.on.title}
        </h1>
        <p className="mt-4 text-lg font-semibold">{view.line}</p>
        <Link href={writeHref(signedIn)} className={`${LARGE_SOLID_BUTTON} mt-8 w-full desk:w-auto`}>
          {view.justNow ? copy.on.firstPost : copy.on.nextPost}
        </Link>
        <p className="mt-6 max-w-[48ch] text-muted-foreground">{copy.on.otherDevice}</p>
        <button type="button" onClick={useDifferentKey} className={`${TEXT_BUTTON} mt-2`}>
          {copy.on.differentKey}
        </button>
      </div>
    );
  }

  return (
    <div className={STEP_COLUMN}>
      <h1 className={HEADING}>{copy.title}</h1>
      {view.step === "saved" ? (
        <p role="status" className="mt-4 text-lg text-muted-foreground">
          {copy.checkingSaved}
        </p>
      ) : (
        <>
          <p className="mt-4 max-w-[48ch] text-lg text-muted-foreground">{copy.intro}</p>
          <form onSubmit={(event) => void submit(event)} className="mt-6 max-w-xl">
            <label htmlFor="pro-key" className="font-semibold">
              {copy.label}
            </label>
            <input
              ref={inputRef}
              id="pro-key"
              type="text"
              value={key}
              maxLength={64}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-invalid={problem?.badKey ?? false}
              aria-describedby={problem ? "pro-key-problem" : undefined}
              onChange={(event) => setKey(event.target.value)}
              className={`${LINE_INPUT} mt-1 font-mono`}
            />
            {problem && (
              <div className="mt-3">
                <p id="pro-key-problem" role="alert" className={INK_ALERT}>
                  {problem.message}
                </p>
                {problem.payAgain && (
                  <Link href="/pricing" className={`${OUTLINE_BUTTON} mt-3`}>
                    {copy.payAgain}
                  </Link>
                )}
              </div>
            )}
            {/* aria-disabled while checking: a disabled button would drop keyboard focus. submit() ignores repeats. */}
            <button
              type="submit"
              aria-disabled={busy}
              className={`${LARGE_SOLID_BUTTON} mt-6 w-full aria-disabled:opacity-60 desk:w-auto`}
            >
              {busy ? copy.checking : copy.button}
            </button>
            <p role="status" className="sr-only">
              {busy ? copy.checking : ""}
            </p>
          </form>
          <details className="mt-6 max-w-[52ch]">
            <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold underline underline-offset-4">
              {copy.where.question}
            </summary>
            <p className="mt-2 text-muted-foreground">{copy.where.gumroad}</p>
            <p className="mt-2 text-muted-foreground">{copy.where.upi}</p>
          </details>
        </>
      )}
    </div>
  );
}
