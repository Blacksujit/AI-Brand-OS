import { hasValidInvite, inviteToken, matchCode } from "@/lib/invite/invite";
import type { AccessCode } from "@/lib/studio/quota";

/** Spec 034 sec 7: only access-code holders get an account. Invite codes and Pro codes that have not expired both count. */
export function eligibleCodes(inviteCodes: readonly string[], accessCodes: ReadonlyMap<string, AccessCode>, now: Date): string[] {
  const today = now.toISOString().slice(0, 10);
  const pro = [...accessCodes].filter(([, entry]) => entry.expiresOn === null || today <= entry.expiresOn).map(([code]) => code);
  return [...new Set([...inviteCodes.map((code) => code.toUpperCase()), ...pro])];
}

/** What the sign-in cookie holds for a typed code, or null when the code does not qualify. Reveals nothing about the code. */
export function proofFor(typed: string, eligible: readonly string[], secret: string): string | null {
  if (secret === "" || typed.trim() === "") return null;
  const match = matchCode(typed, eligible, secret);
  return match === null ? null : inviteToken(match, secret);
}

/** True while the code behind the cookie still qualifies, so removing or expiring a code also stops new sign-ins. */
export function proofCookieValid(cookie: string | undefined, eligible: readonly string[], secret: string): boolean {
  return hasValidInvite(cookie, eligible, secret);
}
