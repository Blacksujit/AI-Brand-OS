"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { SOLID_BUTTON } from "@/features/redpen/styles";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";

export interface PaywallCopy {
  paywallTitle: string;
  paywallBody: string;
}

interface PaywallProps {
  initialCode: string;
  /** Retries the rewrite with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
  /** What the server said about the last try: out of fixes, a wrong code, an outage. */
  error: string | null;
  /** Why Pro is needed here; the used-up free fixes by default. */
  copy?: PaywallCopy;
}

/**
 * Why this needs Pro, a link to pricing, and the field for the code we email after payment.
 * Render it only after a tap the visitor can't finish without Pro (spec 005 US2): it takes focus when it opens.
 */
export function Paywall({ initialCode, onUseCode, busy, error, copy = REDPEN_COPY }: PaywallProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The caller scrolls; focus alone would jump.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section aria-label={copy.paywallTitle} className="max-w-2xl border border-foreground bg-[var(--sheet)] p-6 sm:p-8">
      <h3 ref={titleRef} tabIndex={-1} className="text-2xl font-extrabold text-foreground focus:outline-none">
        {copy.paywallTitle}
      </h3>
      <p className="mt-2 text-muted-foreground">{copy.paywallBody}</p>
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
    </section>
  );
}
