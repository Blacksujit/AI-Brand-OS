import { parseEmail, parseNote, parseRef } from "@/lib/waitlist/email";
import type { WaitlistStore } from "@/lib/waitlist/store";

export const WAITLIST_COPY = {
  invalid: "That doesn't look like an email address. Check it and try again.",
  tooLong: "That email is too long.",
  note: "Keep the note under 200 characters.",
  rate: "Too many tries from this connection today. Try again tomorrow.",
  unavailable: "The waitlist can't save right now. Try again in a few minutes.",
  body: "Send an email address.",
} as const;

export type WaitlistResult =
  | { status: 200; body: { ok: true } }
  | { status: 400 | 429 | 503; body: { error: "validation" | "rate" | "unavailable"; message: string } };

export interface WaitlistDeps {
  /** Null when the settings are missing. */
  store: WaitlistStore | null;
  /** True when this visitor may try again. */
  allow: (ip: string) => Promise<boolean>;
  log: (line: string) => void;
}

const MAX_BODY_CHARS = 2_000;
// A hidden field real people leave empty. Bots fill it, get the normal answer, and nothing is stored.
const HONEYPOT = "website";

const fail = (status: 400 | 429 | 503, error: "validation" | "rate" | "unavailable", message: string): WaitlistResult => ({
  status,
  body: { error, message },
});

/** Never logs the address, the note or the visitor: outcome only (spec 017 R7). */
export async function handleWaitlist(rawBody: string, ip: string, { store, allow, log }: WaitlistDeps): Promise<WaitlistResult> {
  if (rawBody.length > MAX_BODY_CHARS) return fail(400, "validation", WAITLIST_COPY.body);
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "validation", WAITLIST_COPY.body);
  }
  const fields = typeof json === "object" && json !== null ? (json as Record<string, unknown>) : {};

  if (!(await allow(ip))) {
    log("[waitlist] rate limited");
    return fail(429, "rate", WAITLIST_COPY.rate);
  }

  if (typeof fields[HONEYPOT] === "string" && fields[HONEYPOT] !== "") {
    log("[waitlist] honeypot");
    return { status: 200, body: { ok: true } };
  }

  const email = parseEmail(fields.email);
  if (!email.ok) return fail(400, "validation", email.reason === "too-long" ? WAITLIST_COPY.tooLong : WAITLIST_COPY.invalid);
  const note = parseNote(fields.note);
  if (!note.ok) return fail(400, "validation", WAITLIST_COPY.note);

  if (!store) {
    log("[waitlist] not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
    return fail(503, "unavailable", WAITLIST_COPY.unavailable);
  }
  try {
    const source = parseRef(fields.ref);
    await store.add(source ? { email: email.email, note: note.note, source } : { email: email.email, note: note.note });
  } catch (error: unknown) {
    log(`[waitlist] store failed: ${error instanceof Error ? error.message : "unknown"}`);
    return fail(503, "unavailable", WAITLIST_COPY.unavailable);
  }
  log("[waitlist] joined");
  return { status: 200, body: { ok: true } };
}
