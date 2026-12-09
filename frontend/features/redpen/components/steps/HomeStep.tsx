"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, TEXT_LINK } from "@/features/redpen/styles";
import { penFont } from "@/features/roast/fonts";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface HomeStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onHaveDraft: () => void;
}

/** A red pen arrow from the written line back to what was said. */
function PenArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 20" className="absolute -left-[38px] top-1 hidden h-5 w-7 text-[var(--pen)] lg:block">
      <path d="M2 4 C10 4 12 14 24 14 M18 9 L24 14 L17 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** The first screen: the promise, one action, and a made-up example of what was said against what we wrote. */
export function HomeStep({ headingRef, onHaveDraft }: HomeStepProps) {
  const copy = STEP_COPY.home;
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-[88px]">
      <div>
        <StepHeading headingRef={headingRef} big>
          {copy.title}
        </StepHeading>
        <p className="mt-6 max-w-[44ch] text-lg text-muted-foreground">{copy.sub}</p>
        <button type="button" onClick={onHaveDraft} className={`${LARGE_SOLID_BUTTON} mt-8`}>
          {copy.haveDraft}
        </button>
        <p className="mt-5 max-w-[52ch] text-sm text-muted-foreground">
          {copy.privacy}{" "}
          <Link href="/legal/privacy" className={TEXT_LINK}>
            {copy.privacyLink}
          </Link>
        </p>
      </div>

      <section aria-labelledby="home-example">
        <h2 id="home-example" className="text-xl font-extrabold text-foreground">
          {copy.exampleTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{copy.exampleNote}</p>
        <ul className="mt-6 space-y-6">
          {copy.pairs.map((pair) => (
            <li key={pair.wrote} className="relative">
              <PenArrow />
              {"asked" in pair && (
                <p className="text-sm text-muted-foreground">
                  {copy.asked}
                  {pair.asked}
                </p>
              )}
              <p className={`${penFont.className} text-[15px] leading-snug text-muted-foreground`}>{pair.said}</p>
              <p className="mt-1 text-[19px] font-bold leading-snug text-foreground">{pair.wrote}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
