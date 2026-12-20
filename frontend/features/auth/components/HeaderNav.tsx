"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { looksSignedIn } from "@/lib/auth/sessionHint";
import { HEADER_COPY as copy } from "@/features/auth/copy";
import { AccountMenu } from "@/features/auth/components/AccountMenu";

const LINK = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";
/** Signed in, phones show only the account button: its menu holds Workspace and Plans. */
const WIDE_ONLY = "hidden md:inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";

/**
 * Header links. The cookie hint is read after mount, so the server render (which can't see it in a shared header)
 * never disagrees with the first paint; until then an invisible "Sign in" keeps the header from shifting.
 */
export function HeaderNav({ showWaitlist }: { showWaitlist: boolean }) {
  const [hint, setHint] = useState<boolean | null>(null);
  useEffect(() => setHint(looksSignedIn(document.cookie)), []);
  const signedIn = hint === true;
  const link = signedIn ? WIDE_ONLY : LINK;

  return (
    <nav className="flex items-center gap-6 text-[15px] font-semibold text-foreground">
      {signedIn ? (
        <>
          <Link href="/home" className={WIDE_ONLY}>
            {copy.workspace}
          </Link>
          <Link href="/brief" className={WIDE_ONLY}>
            {copy.brief}
          </Link>
        </>
      ) : null}
      {showWaitlist ? (
        <Link href="/waitlist" className={link}>
          {copy.waitlist}
        </Link>
      ) : null}
      <Link href="/pricing" className={link}>
        {copy.pricing}
      </Link>
      {hint === null ? (
        <span aria-hidden="true" className={`${LINK} invisible`}>
          {copy.signIn}
        </span>
      ) : signedIn ? (
        <AccountMenu />
      ) : (
        <Link href="/login" className={LINK}>
          {copy.signIn}
        </Link>
      )}
    </nav>
  );
}
