/** What /brief shows: nothing yet, the locked preview, or the live form (spec 035 S2). */
export type BriefView = "loading" | "locked" | "live";

/**
 * Decides from the saved access code only. This is a display choice, not the gate:
 * the server checks the code before any model call (lib/brief/service.ts), so an
 * expired or typed-in wrong code still ends at the paywall on submit.
 */
export function briefView(codeRead: boolean, accessCode: string): BriefView {
  if (!codeRead) return "loading";
  return accessCode.trim() === "" ? "locked" : "live";
}

/** The "Part of Pro / See Pro" line is an offer, so only someone without a code sees it. */
export function showsProOffer(view: BriefView): boolean {
  return view === "locked";
}
