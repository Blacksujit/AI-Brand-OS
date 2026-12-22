"use client";

import type { RefObject } from "react";
import { STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface MarkFailedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  onTryAgain: () => void;
  onEdit: () => void;
}

const copy = STEP_COPY.markFailed;

/** Marking didn't happen, server or network (spec 038, canvas row 18). The whole draft is shown, so "still here" can be seen. */
export function MarkFailedStep({ headingRef, draft, onTryAgain, onEdit }: MarkFailedStepProps) {
  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">{copy.body}</p>
      <section aria-labelledby="kept-draft" className="mt-8 max-w-[760px] border border-foreground bg-[var(--sheet)] px-5 py-4 sm:px-7">
        <h2 id="kept-draft" className="text-muted-foreground">
          {STEP_COPY.draft.label}
        </h2>
        {/* A long draft scrolls inside the sheet, so "Try again" stays near; focusable for keyboard scrolling. */}
        <p
          tabIndex={0}
          role="group"
          aria-labelledby="kept-draft"
          className="mt-3 max-h-[320px] overflow-y-auto whitespace-pre-wrap break-words text-lg leading-snug text-foreground sm:text-xl"
        >
          {draft}
        </p>
      </section>
      <div className={ACTION_ROW}>
        <button type="button" onClick={onTryAgain} className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {copy.tryAgain}
        </button>
        <button type="button" onClick={onEdit} className={TEXT_BUTTON}>
          {copy.edit}
        </button>
      </div>
    </div>
  );
}
