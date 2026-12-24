"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INVITE_GATE_COPY as copy } from "@/features/invite/copy";
import { INK_ALERT, LARGE_SOLID_BUTTON, LINE_INPUT, TEXT_LINK, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { OfferShell } from "@/features/offer/components/OfferShell";

/** Asks for the access code. A refusal keeps what was typed; the page opens only after the server set the cookie. */
export function InviteGate() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (checking) return;
    if (code.trim() === "") {
      setError(copy.needCode);
      inputRef.current?.focus();
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const response = await fetch("/api/invite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (response.ok) {
        router.refresh();
        return;
      }
      const body: unknown = await response.json().catch(() => null);
      const message = (body as { message?: unknown } | null)?.message;
      setError(typeof message === "string" && message ? message : copy.offline);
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
        <form onSubmit={submit} className="mt-8 max-w-md" noValidate>
          <label htmlFor="invite-code" className="text-base text-muted-foreground">
            {copy.label}
          </label>
          <input
            ref={inputRef}
            id="invite-code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={`${LINE_INPUT} text-lg`}
            aria-invalid={error !== null}
            aria-describedby={error ? "invite-error" : undefined}
          />
          {error && (
            <p id="invite-error" role="alert" className={`mt-4 ${INK_ALERT}`}>
              {error}
            </p>
          )}
          <button type="submit" disabled={checking} className={`${LARGE_SOLID_BUTTON} mt-8 w-full desk:w-auto`}>
            {checking ? copy.checking : copy.submit}
          </button>
          <p className="mt-4 text-base text-muted-foreground">
            {copy.noCode}{" "}
            <Link href="/" className={TEXT_LINK}>
              {copy.join}
            </Link>
          </p>
        </form>
      </div>
    </OfferShell>
  );
}
