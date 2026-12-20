"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { looksSignedIn } from "@/lib/auth/sessionHint";
import { HEADER_COPY as copy } from "@/features/auth/copy";

const LINK = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";

/**
 * "Account" when this browser holds a session cookie, else "Sign in". Read after mount, so the server
 * render (which can't see the cookie in a shared header) never disagrees with the browser's first paint;
 * until then an invisible placeholder keeps the header from shifting.
 */
export function HeaderAccountLink() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => setSignedIn(looksSignedIn(document.cookie)), []);

  if (signedIn === null) {
    return (
      <span aria-hidden="true" className={`${LINK} invisible`}>
        {copy.signIn}
      </span>
    );
  }
  return (
    <Link href={signedIn ? "/account" : "/login"} className={LINK}>
      {signedIn ? copy.account : copy.signIn}
    </Link>
  );
}
