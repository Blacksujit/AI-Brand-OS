/** Where the header sits: the landing page starts the journey; app pages carry the signed-in tabs. */
export type HeaderPlace = "landing" | "app";

export type HeaderItem = "workspace" | "brief" | "waitlist" | "pricing" | "signIn" | "account";

/**
 * Header links, left to right. The landing page never carries the app tabs, but it must not say "Sign in" to someone
 * who is signed in (it reads as having been signed out), so they get the one link into the app instead.
 * `signedIn` is null until the cookie hint is read; that renders as signed out.
 */
export function headerItems(place: HeaderPlace, signedIn: boolean | null, showWaitlist: boolean): HeaderItem[] {
  const waitlist: HeaderItem[] = showWaitlist ? ["waitlist"] : [];
  if (signedIn !== true) return [...waitlist, "pricing", "signIn"];
  if (place === "landing") return [...waitlist, "pricing", "workspace"];
  return ["workspace", "brief", ...waitlist, "pricing", "account"];
}

/** Where the brand name leads. */
export function brandHref(signedIn: boolean | null): "/home" | "/" {
  return signedIn === true ? "/home" : "/";
}
