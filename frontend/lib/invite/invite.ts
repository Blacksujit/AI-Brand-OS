import { createHmac, timingSafeEqual } from "node:crypto";

export const INVITE_COOKIE = "ps_invite";
export const INVITE_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MIN_CODE_LENGTH = 6;

/** Codes from `INVITE_CODES`: comma separated, trimmed, upper-cased. Too-short entries are dropped so a typo can't open the door. */
export function parseInviteCodes(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter((code) => code.length >= MIN_CODE_LENGTH);
}

/** What the cookie holds: a keyed hash, so the cookie never reveals the code and dies when the code or secret is removed. */
export function inviteToken(code: string, secret: string): string {
  return createHmac("sha256", secret).update(`invite:${code.trim().toUpperCase()}`).digest("hex");
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** The configured code the visitor typed, or null. Checks every code so timing does not show which one was close. */
export function matchCode(given: string, codes: readonly string[], secret: string): string | null {
  const typed = inviteToken(given, secret);
  let found: string | null = null;
  for (const code of codes) {
    if (sameText(inviteToken(code, secret), typed)) found = code;
  }
  return found;
}

/** True when the cookie value is the token of a code that is still configured. */
export function hasValidInvite(cookieValue: string | undefined, codes: readonly string[], secret: string): boolean {
  if (!cookieValue || secret === "") return false;
  let ok = false;
  for (const code of codes) {
    if (sameText(inviteToken(code, secret), cookieValue)) ok = true;
  }
  return ok;
}
