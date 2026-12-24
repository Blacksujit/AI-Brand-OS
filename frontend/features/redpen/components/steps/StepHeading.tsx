"use client";

import type { ReactNode, RefObject } from "react";
import { PAGE_HEADING_SIZE, STEP_HEADING } from "@/features/redpen/styles";

const SIZES = {
  landing: "text-[66px] leading-[0.9] max-[359px]:text-[58px] desk:text-[80px]",
  page: `${PAGE_HEADING_SIZE} text-balance`,
  question: "text-[36px] leading-[1.02] md:text-[54px]",
} as const;

interface StepHeadingProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
  /** The landing headline is larger; a question can run long, so it is smaller. */
  size?: keyof typeof SIZES;
}

/** The step's single `h1`. It takes focus on each move (useStepHistory), so screen readers hear the new step. */
export function StepHeading({ headingRef, children, size = "page" }: StepHeadingProps) {
  return (
    <h1 ref={headingRef} tabIndex={-1} className={`font-display uppercase ${STEP_HEADING} ${SIZES[size]}`}>
      {children}
    </h1>
  );
}
