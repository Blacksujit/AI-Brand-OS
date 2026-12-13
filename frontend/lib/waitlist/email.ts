export const MAX_EMAIL_LENGTH = 254;
export const MAX_NOTE_LENGTH = 200;

// One @, no spaces or control characters, a dot in the domain. Real validation is the invite itself.
const SHAPE = /^[^\s@\u0000-\u001f]+@[^\s@\u0000-\u001f]+\.[^\s@\u0000-\u001f]{2,}$/;

export type ParsedEmail = { ok: true; email: string } | { ok: false; reason: "invalid" | "too-long" };

/** Trims and lowercases, so "Ana@X.com " and "ana@x.com" are one person. */
export function parseEmail(raw: unknown): ParsedEmail {
  if (typeof raw !== "string") return { ok: false, reason: "invalid" };
  const email = raw.trim().toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH) return { ok: false, reason: "too-long" };
  if (!SHAPE.test(email)) return { ok: false, reason: "invalid" };
  return { ok: true, email };
}

/** Collapses whitespace and control characters; empty becomes null. Longer than the cap is refused, not cut. */
export function parseNote(raw: unknown): { ok: true; note: string | null } | { ok: false } {
  if (raw === undefined || raw === null) return { ok: true, note: null };
  if (typeof raw !== "string") return { ok: false };
  const note = raw.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim();
  if (note.length > MAX_NOTE_LENGTH) return { ok: false };
  return { ok: true, note: note || null };
}

/**
 * A campaign tag such as `li-post-1` from `?ref=`. It says which post or channel brought a visitor, never who.
 * Anything else is dropped, not rejected: a bad tag must never stop someone joining.
 */
export function parseRef(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const tag = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{0,31}$/.test(tag) ? tag : null;
}
