"use client";

import type { ReactNode, RefObject } from "react";
import { STEP_HEADING } from "@/features/redpen/styles";

interface StepHeadingProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
  /** Home's headline is larger than the other steps'. */
  big?: boolean;
}

/** The step's single `h1`. It takes focus on each move (useStepHistory), so screen readers hear the new step. */
export function StepHeading({ headingRef, children, big = false }: StepHeadingProps) {
  const size = big
    ? "text-[66px] leading-[0.9] lg:text-[88px]"
    : "text-[44px] leading-[0.95] sm:text-[60px]";
  return (
    <h1 ref={headingRef} tabIndex={-1} className={`font-display uppercase ${STEP_HEADING} ${size}`}>
      {children}
    </h1>
  );
}
