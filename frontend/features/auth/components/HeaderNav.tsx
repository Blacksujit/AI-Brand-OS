"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { looksSignedIn } from "@/lib/auth/sessionHint";
import { HEADER_COPY as copy } from "@/features/auth/copy";
import { AccountMenu } from "@/features/auth/components/AccountMenu";
import { headerItems, type HeaderItem, type HeaderPlace } from "@/features/auth/headerItems";

const LINK = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";
/** Signed in, phones show only the account button: its menu holds Workspace and Plans. */
const WIDE_ONLY = "hidden md:inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";

const HREF: Record<Exclude<HeaderItem, "account">, string> = {
  workspace: "/home",
  brief: "/brief",
  waitlist: "/waitlist",
  pricing: "/pricing",
  signIn: "/login",
};

/**
 * Header links. On app pages the cookie hint is read after mount, so the server render (which can't see it in a
 * shared header) never disagrees with the first paint; until then an invisible "Sign in" keeps the header from
 * shifting. The landing page never reads it: its links are the same for everyone.
 */
export function HeaderNav({ showWaitlist, place }: { showWaitlist: boolean; place: HeaderPlace }) {
  const [hint, setHint] = useState<boolean | null>(null);
  useEffect(() => {
    if (place === "app") setHint(looksSignedIn(document.cookie));
  }, [place]);
  const items = headerItems(place, hint, showWaitlist);
  const signedIn = items.includes("account");

  return (
    <nav className="flex items-center gap-6 text-[15px] font-semibold text-foreground">
      {items.map((item) => {
        if (item === "account") return <AccountMenu key={item} />;
        if (item === "signIn" && place === "app" && hint === null) {
          return (
            <span key={item} aria-hidden="true" className={`${LINK} invisible`}>
              {copy.signIn}
            </span>
          );
        }
        // Signed in, everything but the account button folds into its menu on phones.
        const className = signedIn ? WIDE_ONLY : LINK;
        return (
          <Link key={item} href={HREF[item]} className={className}>
            {copy[item]}
          </Link>
        );
      })}
    </nav>
  );
}
