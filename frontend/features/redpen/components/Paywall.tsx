"use client";

import Link from "next/link";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { SOLID_BUTTON } from "@/features/redpen/ui";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";

interface PaywallProps {
  initialCode: string;
  /** Retries the rewrite with this code. */
  onUseCode: (code: string) => void;
  busy: boolean;
  /** Why Pro is needed here; the used-up free fixes by default. */
  copy?: { paywallTitle: string; paywallBody: string };
}

/** Shown on a 402: link to Pro, plus a place to paste the access code we email after payment. */
export function Paywall({ initialCode, onUseCode, busy, copy = REDPEN_COPY }: PaywallProps) {
  return (
    <div role="alert" className="max-w-2xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
      <h3 className="text-2xl font-extrabold text-foreground">{copy.paywallTitle}</h3>
      <p className="mt-2 text-muted-foreground">{copy.paywallBody}</p>
      <Link href="/pricing" className={`${SOLID_BUTTON} mt-5`}>
        {REDPEN_COPY.paywallLink}
      </Link>

      <div className="mt-6">
        <AccessCodeForm id="fix-access-code" initialCode={initialCode} onUseCode={onUseCode} busy={busy} />
      </div>
    </div>
  );
}
