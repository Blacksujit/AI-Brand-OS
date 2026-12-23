"use client";

import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, INK_ALERT, LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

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
  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">{copy.body}</p>
      {notice}
      <p role="alert" className={`${INK_ALERT} mt-6`}>
        {error}
      </p>
      <ToldSheet title={STEP_COPY.asking.yourAnswers} draft={draft} questions={questions} answers={answers} />
      <div className={ACTION_ROW}>
        <button type="button" onClick={onTryAgain} disabled={busy} className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {copy.tryAgain}
        </button>
        <button type="button" onClick={onChange} disabled={busy} className={TEXT_BUTTON}>
          {copy.change}
        </button>
      </div>
    </div>
  );
}
