"use client";

import { useRef, useEffect, type ReactNode, type RefObject } from "react";
import { STEP_COPY } from "@/features/redpen/copy";
import { Paywall } from "@/features/redpen/components/Paywall";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface LimitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  initialCode: string;
  onUseCode: (code: string) => void;
  busy: boolean;
  /** A problem with the last code: wrong, used up, or an outage. Null when only the free posts ran out. */
  error: string | null;
  notice: ReactNode;
}

/** The 402 screen: the free posts are used, the answers stay, and the paywall shows the way on. */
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
      <div className="mt-8">
        <Paywall
          initialCode={initialCode}
          onUseCode={onUseCode}
          busy={busy}
          error={error}
          copy={copy.paywall}
          autoFocus={false}
        />
      </div>
    </div>
  );
}
