"use client";

import { useMemo, type RefObject } from "react";
import { slopReport } from "@/lib/roast/score";
import { markablePhrases } from "@/lib/roast/markup";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import { STEP_COPY } from "@/features/redpen/copy";
import { StageLine } from "@/features/redpen/components/StageLine";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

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
  const title = kind === "roast" ? STEP_COPY.roasting.title : copy.looking;
  const note = kind === "roast" ? STEP_COPY.roasting.note : copy.lookingNote;
  // The quick rule check runs in the browser, so the pen can strike the stock phrases before the full read lands.
  const phrases = useMemo(() => (kind === "roast" ? markablePhrases(slopReport(draft.trim()).signals) : []), [kind, draft]);
  return (
    <div className="max-w-3xl">
      <StepHeading headingRef={headingRef}>{title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">
        {note}
        {slow && <span className="ml-2 text-foreground">{copy.slow}</span>}
      </p>
      <div className="mt-6">
        <StageLine stages={STEP_COPY.pipeline[kind]} />
      </div>
      <section className="mt-8">
        <h2 className="text-sm text-muted-foreground">{kind === "roast" ? STEP_COPY.roasting.early : copy.yourDraft}</h2>
        {kind === "roast" ? (
          <div className="mt-2">
            <MarkedPost text={draft} phrases={phrases} />
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap border-l-4 border-muted-foreground pl-4 text-[17px] text-foreground">{draft}</p>
        )}
      </section>
    </div>
  );
}
