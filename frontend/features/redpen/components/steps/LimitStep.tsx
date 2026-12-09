"use client";

import { useRef, useEffect, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { AccessCodeForm } from "@/features/redpen/components/AccessCodeForm";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface LimitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  initialCode: string;
  onUseCode: (code: string) => void;
  busy: boolean;
  /** What the server said about the last code: wrong, used up, or an outage. */
  error: string | null;
  notice: ReactNode;
}

/** The 402 screen: why we stopped, that the answers stay, and the two ways on (a code, or Pro by UPI). */
export function LimitStep({ headingRef, initialCode, onUseCode, busy, error, notice }: LimitStepProps) {
  const copy = STEP_COPY.limit;
  const wrapper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    wrapper.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div ref={wrapper} className="max-w-2xl">
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      {notice}
      <p className="mt-4 text-lg text-muted-foreground">{copy.body}</p>
      <section className="mt-8 border border-foreground bg-[var(--sheet)] p-6">
        <h2 className="text-2xl font-extrabold text-foreground">{copy.price}</h2>
        <p className="mt-2 text-muted-foreground">{copy.priceBody}</p>
        <Link href="/pricing" className={`${LARGE_SOLID_BUTTON} mt-5`}>
          {copy.getPro}
        </Link>
        <div className="mt-6">
          <AccessCodeForm id="fix-access-code" initialCode={initialCode} onUseCode={onUseCode} busy={busy} />
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-[var(--pen)]">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
