"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { INVITE_GATE_COPY as copy } from "@/features/invite/copy";
import { LARGE_SOLID_BUTTON, LINE_INPUT, TEXT_LINK, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { headlineFont } from "@/features/roast/fonts";

/** Asks for the access code. A refusal keeps what was typed; the page opens only after the server set the cookie. */
export function InviteGate() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (checking) return;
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
    <>
      <OfferHeader />
      <main className={STEP_COLUMN}>
        <h1 className={`${headlineFont.className} ${STEP_HEADING} text-[54px] leading-[0.92] tracking-tight sm:text-[72px]`}>{copy.title}</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub}</p>
        <form onSubmit={submit} className="mt-8 max-w-md" noValidate>
          <label htmlFor="invite-code" className="text-sm text-muted-foreground">
            {copy.label}
          </label>
          <input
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
            <p id="invite-error" role="alert" className="mt-4 border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
              {error}
            </p>
          )}
          <button type="submit" disabled={checking || code.trim() === ""} className={`${LARGE_SOLID_BUTTON} mt-8 w-full sm:w-auto`}>
            {checking ? copy.checking : copy.submit}
          </button>
          <p className="mt-4 text-sm text-muted-foreground">
            {copy.noCode}{" "}
            <Link href="/" className={TEXT_LINK}>
              {copy.join}
            </Link>
          </p>
        </form>
      </main>
    </>
  );
}
