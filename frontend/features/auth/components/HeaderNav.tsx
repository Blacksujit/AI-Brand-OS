"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HEADER_COPY as copy } from "@/features/auth/copy";
import { AccountMenu } from "@/features/auth/components/AccountMenu";
import { headerItems, TAB_HREF, type HeaderItem, type HeaderPlace } from "@/features/auth/headerItems";
import { useSignedInHint } from "@/features/auth/useSignedInHint";

const LINK = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";
/** Signed in, phones show only the account button: its menu holds Workspace and Plans. */
const WIDE_ONLY =
  "hidden md:inline-flex min-h-[44px] items-center underline-offset-4 hover:underline aria-[current=page]:font-extrabold aria-[current=page]:underline aria-[current=page]:decoration-[3px] aria-[current=page]:underline-offset-8";

const HREF: Record<Exclude<HeaderItem, "account">, string> = {
  ...TAB_HREF,
  workspace: "/home",
  brief: "/brief",
  waitlist: "/waitlist",
  pricing: "/pricing",
  signIn: "/login",
};

/**
 * Header links. Until the cookie hint is read, an invisible "Sign in" keeps the header from shifting and never tells
 * a signed-in visitor to sign in.
 */
export function HeaderNav({ showWaitlist, place }: { showWaitlist: boolean; place: HeaderPlace }) {
  const path = usePathname();
  const hint = useSignedInHint();
  const items = headerItems(place, hint, showWaitlist);
  const signedIn = items.includes("account");

  return (
    <nav className={`flex items-center gap-6 text-[15px] font-semibold text-foreground ${place === "journey" ? "desk:gap-8 desk:text-lg" : ""}`}>
      {items.map((item) => {
        if (item === "account") return <AccountMenu key={item} />;
        if (item === "signIn" && hint === null) {
          return (
            <span key={item} aria-hidden="true" className={`${LINK} invisible`}>
              {copy.signIn}
            </span>
          );
        }
        // Signed in, everything but the account button folds into its menu on phones.
        const className = signedIn ? WIDE_ONLY : LINK;
        return (
          <Link key={item} href={HREF[item]} aria-current={place === "journey" && path === HREF[item] ? "page" : undefined} className={className}>
            {copy[item]}
          </Link>
        );
      })}
    </nav>
  );
}
