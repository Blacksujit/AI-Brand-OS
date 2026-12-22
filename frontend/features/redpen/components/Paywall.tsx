"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { payableItems, TURN_ON_PRO } from "@/features/offer/content";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";

export interface PaywallCopy {
  paywallTitle: string;
  /** What Pro gives here, in one line. The price line is shared, so leave it out. */
  paywallBody: string;
}

interface PaywallProps {
  initialCode: string;
  /** Tries again with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
  /** A problem with the last try: a wrong or used-up code, an outage. */
  error: string | null;
  /** Why Pro is needed here. */
  copy: PaywallCopy;
  /** Take focus when shown. Leave on when a tap opened it; turn off where the page already focuses a heading. */
  autoFocus?: boolean;
}

/**
 * The one paywall (spec 035 S2), used at the free limit, on X/Threads versions and on /brief:
 * what Pro gives, the price, one button to pricing, and the field for the code we email after payment.
 */
export function Paywall({ initialCode, onUseCode, busy, error, copy, autoFocus = true }: PaywallProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The caller scrolls; focus alone would jump.
  useEffect(() => {
    if (autoFocus) titleRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  return (
    <section aria-label={copy.paywallTitle} className="max-w-2xl border border-foreground bg-[var(--sheet)] p-6 sm:p-8">
      <h3 ref={titleRef} tabIndex={-1} className="text-2xl font-extrabold text-foreground focus:outline-none">
        {copy.paywallTitle}
      </h3>
      <p className="mt-2 text-muted-foreground">{copy.paywallBody}</p>
      <p className="mt-2 font-semibold text-foreground">{REDPEN_COPY.paywallPrice(payableItems["pro-month"].amountInr)}</p>
      <Link href="/pricing" className={`${SOLID_BUTTON} mt-5`}>
        {REDPEN_COPY.paywallLink}
      </Link>

      <div className="mt-6">
        <AccessCodeForm id="fix-access-code" initialCode={initialCode} onUseCode={onUseCode} busy={busy} />
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-muted-foreground">
        {busy ? REDPEN_COPY.codeBusy : ""}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--pen)]">
          {error}
        </p>
      )}
      <Link href={TURN_ON_PRO.href} className={TEXT_BUTTON}>
        {TURN_ON_PRO.alreadyPaid}
      </Link>
    </section>
  );
}
