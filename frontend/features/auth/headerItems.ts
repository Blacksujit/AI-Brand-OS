/** Where the header sits: the landing page starts the journey; app pages carry the signed-in tabs. */
export type HeaderPlace = "landing" | "app";

export type HeaderItem = "workspace" | "brief" | "waitlist" | "pricing" | "signIn" | "account";

/**
 * Header links, left to right. The landing page shows only Pricing and Sign in, signed in or not:
 * /login sends a signed-in visitor straight to /home, so Sign in is the one way into the app from there.
 * `signedIn` is null until the cookie hint is read; that renders as signed out.
 */
export function headerItems(place: HeaderPlace, signedIn: boolean | null, showWaitlist: boolean): HeaderItem[] {
  const waitlist: HeaderItem[] = showWaitlist ? ["waitlist"] : [];
  if (place === "landing" || signedIn !== true) return [...waitlist, "pricing", "signIn"];
  return ["workspace", "brief", ...waitlist, "pricing", "account"];
}
