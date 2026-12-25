"use client";

import type { RefObject } from "react";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SHEET_END, JOURNEY_SMALL } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { StepPerch } from "@/features/redpen/components/steps/StepPerch";

interface MarkFailedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  onTryAgain: () => void;
  onEdit: () => void;
}

const copy = STEP_COPY.markFailed;

/** Marking didn't happen, server or network (spec 038, canvas row 18). The whole draft is shown, so "still here" can be seen. */
export function MarkFailedStep({ headingRef, draft, onTryAgain, onEdit }: MarkFailedStepProps) {
  const desk = useDesk();
  const actions = (
    <JourneyActions
      button={
        <button type="button" onClick={onTryAgain} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {copy.tryAgain}
        </button>
      }
      links={
        <button type="button" onClick={onEdit} className={JOURNEY_LINK}>
          {copy.edit}
        </button>
      }
    />
  );
  return (
    <JourneyScreen headingRef={headingRef} title={copy.title} perch={<StepPerch>{copy.body}</StepPerch>} dock={!desk && actions}>
      <section aria-labelledby="kept-draft" className={JOURNEY_SHEET}>
        <h2 id="kept-draft" className={JOURNEY_SMALL}>
          {STEP_COPY.draft.label}
        </h2>
        {/* A long draft scrolls inside the sheet, so "Try again" stays near; focusable for keyboard scrolling. */}
        <p tabIndex={0} role="group" aria-labelledby="kept-draft" className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap break-words">
          {draft}
        </p>
        {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
      </section>
    </JourneyScreen>
  );
}
