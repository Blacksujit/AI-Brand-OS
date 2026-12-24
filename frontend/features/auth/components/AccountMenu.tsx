"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { readAccount, type AccountView } from "@/features/auth/account";
import { ACCOUNT_MENU_COPY as copy, HEADER_COPY, initialOf, planLine } from "@/features/auth/copy";
import { ACCESS_CODE_CHANGED, loadAccessCode } from "@/features/offer/accessCode";
import { POST_USED } from "@/features/offer/postUsed";

const LINK = "inline-flex min-h-[44px] items-center underline-offset-4 hover:underline";
const ITEM =
  "flex min-h-[44px] w-full items-center px-4 text-left text-[15px] font-semibold underline-offset-4 hover:underline focus-visible:underline";

/**
 * The header's account button (spec 036 S3). Rendered only when the browser holds a session cookie; the server's
 * answer decides the rest: signed out after all -> "Sign in", else a menu with who, plan, places and Sign out.
 * A disclosure (button + panel of links), not an ARIA menu: Tab moves through it like any other links.
 */
export function AccountMenu() {
  const [view, setView] = useState<AccountView | null>(null);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const firstItem = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let latest = 0;
    const read = () => {
      const mine = ++latest;
      readAccount(fetch, loadAccessCode()).then((next) => mine === latest && setView(next));
    };
    read();
    window.addEventListener(ACCESS_CODE_CHANGED, read);
    window.addEventListener(POST_USED, read);
    return () => {
      latest = -1;
      window.removeEventListener(ACCESS_CODE_CHANGED, read);
      window.removeEventListener(POST_USED, read);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    firstItem.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  if (view && !view.signedIn) {
    return (
      <Link href="/login" className={LINK}>
        {HEADER_COPY.signIn}
      </Link>
    );
  }

  const name = view?.firstName ?? HEADER_COPY.account;
  const initial = view ? initialOf(view.firstName, view.email) : "";
  const plan = view ? planLine(view.allowance) : null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || !open) return;
    event.preventDefault();
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div
      ref={root}
      className="sm:relative"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        // Safari doesn't focus a clicked button, so focus goes to nothing (null) mid-click: closing then would
        // cancel the click on Sign out. Clicks outside are handled by pointerdown above.
        const next = event.relatedTarget as Node | null;
        if (next && !root.current?.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={copy.buttonLabel(name)}
        onClick={() => setOpen((was) => !was)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-foreground bg-[var(--sheet)] px-3 py-1 font-semibold hover:bg-[var(--paper)]"
      >
        {initial ? (
          <span aria-hidden="true" className="font-hand -rotate-6 text-[22px] font-bold leading-none text-[var(--pen)]">
            {initial}
          </span>
        ) : null}
        <span className="max-w-[10ch] truncate">{name}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="fixed inset-x-3 top-[68px] z-20 border border-foreground bg-[var(--sheet)] py-2 shadow-[4px_4px_0_var(--hairline)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
      >
        {/* Both lines keep their height while empty: details that arrive late must not move the items under a click. */}
        <div className="border-b border-[var(--hairline)] px-4 pb-3 pt-1">
          <p className="h-5 truncate text-base text-foreground" title={view?.email ?? undefined}>
            {view?.email}
          </p>
          <p className="mt-1 h-5 truncate text-base text-muted-foreground">{plan}</p>
        </div>
        <ul className="py-1">
          <li>
            <Link ref={firstItem} href="/home" className={ITEM} onClick={() => setOpen(false)}>
              {copy.workspace}
            </Link>
          </li>
          <li>
            <Link href="/brief" className={ITEM} onClick={() => setOpen(false)}>
              {copy.brief}
            </Link>
          </li>
          <li>
            <Link href="/account" className={ITEM} onClick={() => setOpen(false)}>
              {copy.account}
            </Link>
          </li>
          <li>
            <Link href="/pricing" className={ITEM} onClick={() => setOpen(false)}>
              {copy.plans}
            </Link>
          </li>
        </ul>
        <form action="/api/auth/logout" method="post" className="border-t border-[var(--hairline)] pt-1">
          <button type="submit" className={`${ITEM} text-[var(--pen)]`}>
            {copy.signOut}
          </button>
        </form>
      </div>
    </div>
  );
}
