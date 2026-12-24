"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { joinWaitlist } from "@/lib/waitlist/client";
import { MAX_NOTE_LENGTH } from "@/lib/waitlist/email";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";
import { INK_ALERT, LARGE_SOLID_BUTTON, LINE_INPUT, TEXT_LINK } from "@/features/redpen/styles";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "joined" } | { kind: "error"; message: string };

/** Email plus an optional note. Typed values stay on every failure; "joined" shows only after the server said so. */
export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const emailRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (status.kind === "sending") return;
    if (email.trim() === "") {
      setStatus({ kind: "error", message: copy.needEmail });
      emailRef.current?.focus();
      return;
    }
    setStatus({ kind: "sending" });
    const ref = new URLSearchParams(window.location.search).get("ref") ?? undefined;
    const outcome = await joinWaitlist({ email, note, website, ref });
    if (outcome.kind === "joined") {
      setStatus({ kind: "joined" });
      requestAnimationFrame(() => doneRef.current?.focus());
    } else {
      setStatus({ kind: "error", message: outcome.message });
    }
  }

  if (status.kind === "joined") {
    return (
      <div role="status" className="mt-8">
        <h2 ref={doneRef} tabIndex={-1} className={`font-display uppercase text-[44px] leading-[0.95] focus:outline-none`}>
          {copy.doneTitle}
        </h2>
        <p className="mt-4 max-w-[44ch] text-lg text-muted-foreground">{copy.doneBody}</p>
        <Link href="/try" className={`${TEXT_LINK} mt-6 inline-block`}>
          Got an access code? Enter it
        </Link>
      </div>
    );
  }

  const sending = status.kind === "sending";
  return (
    <form onSubmit={submit} className="mt-8 max-w-md" noValidate>
      <label htmlFor="waitlist-email" className="text-base text-muted-foreground">
        {copy.emailLabel}
      </label>
      <input
        ref={emailRef}
        id="waitlist-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={`${LINE_INPUT} text-lg`}
        aria-invalid={status.kind === "error"}
        aria-describedby={status.kind === "error" ? "waitlist-error" : undefined}
      />

      <label htmlFor="waitlist-note" className="mt-6 block text-base text-muted-foreground">
        {copy.noteLabel}
      </label>
      <input
        id="waitlist-note"
        type="text"
        maxLength={MAX_NOTE_LENGTH}
        placeholder={copy.notePlaceholder}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className={LINE_INPUT}
      />

      {/* Real visitors never see or reach this field; bots fill it and are dropped on the server. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="waitlist-website">Website</label>
        <input id="waitlist-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {status.kind === "error" && (
        <p id="waitlist-error" role="alert" className={`mt-4 ${INK_ALERT}`}>
          {status.message}
        </p>
      )}

      <button type="submit" disabled={sending} className={`${LARGE_SOLID_BUTTON} mt-8 w-full desk:w-auto`}>
        {sending ? copy.sending : copy.submit}
      </button>
      <p className="mt-4 text-base text-muted-foreground">
        {copy.privacy}{" "}
        <Link href="/legal/privacy" className={TEXT_LINK}>
          Privacy
        </Link>
      </p>
    </form>
  );
}
