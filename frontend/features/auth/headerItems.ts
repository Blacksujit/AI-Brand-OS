/** Where the header sits: the landing page starts the journey; app pages link to the workspace; journey pages carry Home, Write, Facts. */
export type HeaderPlace = "landing" | "app" | "journey";

export const TAB_ITEMS = ["home", "write", "facts"] as const;
export type TabItem = (typeof TAB_ITEMS)[number];
export const TAB_HREF: Record<TabItem, string> = { home: "/home", write: "/write", facts: "/facts" };

export type HeaderItem = TabItem | "workspace" | "brief" | "waitlist" | "pricing" | "signIn" | "account";

/**
 * Header links, left to right. The landing page never carries the app tabs, but it must not say "Sign in" to someone
 * who is signed in (it reads as having been signed out), so they get the one link into the app instead.
 * `signedIn` is null until the cookie hint is read; that renders as signed out.
 */
export function headerItems(place: HeaderPlace, signedIn: boolean | null, showWaitlist: boolean): HeaderItem[] {
  const waitlist: HeaderItem[] = showWaitlist ? ["waitlist"] : [];
  if (signedIn !== true) return [...waitlist, "pricing", "signIn"];
  if (place === "landing") return [...waitlist, "pricing", "workspace"];
  // Monday brief and Pricing are in the account menu.
  if (place === "journey") return [...TAB_ITEMS, "account"];
  return ["workspace", "brief", ...waitlist, "pricing", "account"];
}

/** Where the brand name leads. */
export function brandHref(signedIn: boolean | null): "/home" | "/" {
  return signedIn === true ? "/home" : "/";
}

/** Where "write a post" leads: the writing desk needs an account, so a signed-out buyer starts on /try. */
export function writeHref(signedIn: boolean | null): "/write" | "/try" {
  return signedIn === true ? "/write" : "/try";
}
