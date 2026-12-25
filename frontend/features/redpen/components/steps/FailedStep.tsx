"use client";

import type { ReactNode, RefObject } from "react";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_LINK, JOURNEY_SHEET_END } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { StepPerch } from "@/features/redpen/components/steps/StepPerch";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";

interface FailedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  error: string;
  onTryAgain: () => void;
  onChange: () => void;
  busy: boolean;
  /** Why the saved Pro code didn't count, if it didn't. */
  notice: ReactNode;
}

/**
 * A rewrite that didn't happen after the answers were given: nothing is lost and no free post was used (ADR-007; spec 038, canvas row 18).
 */
export function FailedStep({ headingRef, draft, questions, answers, error, onTryAgain, onChange, busy, notice }: FailedStepProps) {
  const copy = STEP_COPY.failed;
  const desk = useDesk();
  const actions = (
    <JourneyActions
      button={
        <button type="button" onClick={onTryAgain} disabled={busy} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {copy.tryAgain}
        </button>
      }
      links={
        <button type="button" onClick={onChange} disabled={busy} className={JOURNEY_LINK}>
          {copy.change}
        </button>
      }
    />
  );
  return (
    <JourneyScreen headingRef={headingRef} title={copy.title} perch={<StepPerch>{copy.body}</StepPerch>} dock={!desk && actions}>
      <p role="alert" className={JOURNEY_ALERT}>
        {error}
      </p>
      {notice}
      <JourneySection title={STEP_COPY.asking.yourAnswers}>
        <ToldSheet draft={draft} questions={questions} answers={answers}>
          {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
        </ToldSheet>
      </JourneySection>
    </JourneyScreen>
  );
}
