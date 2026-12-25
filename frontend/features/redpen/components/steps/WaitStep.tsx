"use client";

import { useMemo, type RefObject } from "react";
import { slopReport } from "@/lib/roast/score";
import { markablePhrases } from "@/lib/roast/markup";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_SHEET } from "@/features/layout/styles";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import { STEP_COPY } from "@/features/redpen/copy";
import { StageLine } from "@/features/redpen/components/StageLine";
import { StepPerch } from "@/features/redpen/components/steps/StepPerch";

interface WaitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Which request is running. Writing the post has its own screen (WritingStep). */
  kind: "roast" | "questions";
  draft: string;
  slow: boolean;
}

/** A wait that shows the visitor's own words, so nothing looks lost; says so plainly when it runs long. */
export function WaitStep({ headingRef, kind, draft, slow }: WaitStepProps) {
  const copy = STEP_COPY.asking;
  const roasting = kind === "roast";
  // The quick rule check runs in the browser, so the pen can strike the stock phrases before the full read lands.
  const phrases = useMemo(() => (roasting ? markablePhrases(slopReport(draft.trim()).signals) : []), [roasting, draft]);
  return (
    <JourneyScreen
      headingRef={headingRef}
      title={roasting ? STEP_COPY.roasting.title : copy.looking}
      perch={<StepPerch>{roasting ? STEP_COPY.roasting.note : copy.lookingNote}</StepPerch>}
    >
      <section aria-label={copy.yourDraft}>
        {roasting ? <MarkedPost text={draft} phrases={phrases} /> : <p className={`whitespace-pre-wrap break-words ${JOURNEY_SHEET}`}>{draft}</p>}
      </section>
      {/* Stays in view under a draft of any length. */}
      <div className="sticky bottom-0 mt-4 bg-background py-4">
        <StageLine stages={STEP_COPY.pipeline[kind]} />
        <p aria-live="polite" className="mt-1 font-bold empty:hidden">
          {slow && copy.slow}
        </p>
      </div>
      {roasting && phrases.length > 0 && <p className={JOURNEY_HELP}>{STEP_COPY.roasting.early}</p>}
    </JourneyScreen>
  );
}
