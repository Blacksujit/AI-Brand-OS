"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { LOGIN_COPY as copy, type LoginProblem } from "@/features/auth/copy";
import { LARGE_SOLID_BUTTON, LINE_INPUT, TEXT_LINK, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { OfferShell } from "@/features/offer/components/OfferShell";

interface LoginFormProps {
  problem: LoginProblem | null;
}

/** Step 1: the access code. Step 2: a link to Google, shown only after the server accepted the code. */
export function LoginForm({ problem }: LoginFormProps) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(problem ? copy.problems[problem] : null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (checking) return;
    setChecking(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (response.ok) {
        setAccepted(true);
        setCode("");
      } else {
        const body: unknown = await response.json().catch(() => null);
        const message = (body as { message?: unknown } | null)?.message;
        setError(typeof message === "string" && message ? message : copy.offline);
      }
    } catch {
      setError(copy.offline);
    }
    setChecking(false);
  }

  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase ${STEP_HEADING} text-[54px] leading-[0.92] sm:text-[72px]`}>{copy.title}</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub}</p>
        {accepted ? (
          <div className="mt-8 max-w-md">
            <p role="status" className="text-sm text-muted-foreground">
              {copy.accepted}
            </p>
            <a href="/api/auth/google" className={`${LARGE_SOLID_BUTTON} mt-6 inline-block w-full text-center sm:w-auto`}>
              {copy.google}
            </a>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 max-w-md" noValidate>
            <label htmlFor="signin-code" className="text-sm text-muted-foreground">
              {copy.label}
            </label>
            <input
              id="signin-code"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${LINE_INPUT} text-lg`}
              aria-invalid={error !== null}
              aria-describedby={error ? "signin-error" : undefined}
            />
            {error && (
              <p id="signin-error" role="alert" className="mt-4 border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
                {error}
              </p>
            )}
            <button type="submit" disabled={checking || code.trim() === ""} className={`${LARGE_SOLID_BUTTON} mt-8 w-full sm:w-auto`}>
              {checking ? copy.checking : copy.check}
            </button>
            <p className="mt-4 text-sm text-muted-foreground">
              {copy.noCode}{" "}
              <Link href="/waitlist" className={TEXT_LINK}>
                {copy.join}
              </Link>
            </p>
          </form>
        )}
      </div>
    </OfferShell>
  );
}
