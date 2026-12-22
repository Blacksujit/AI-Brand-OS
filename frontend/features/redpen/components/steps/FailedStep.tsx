"use client";

import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface FailedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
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
 * A rewrite that didn't happen after the answers were given: nothing is lost and no free post was used (ADR-007).
 */
export function FailedStep({ headingRef, questions, answers, error, onTryAgain, onChange, busy, notice }: FailedStepProps) {
  const copy = STEP_COPY.failed;
  const given = questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
  return (
    <div className="max-w-2xl">
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">{copy.body}</p>
      {notice}
      <p role="alert" className="mt-4 border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
        {error}
      </p>
      <ul className="mt-6 space-y-2">
        {given.map((question) => (
          <li key={question.id} className="border-l-4 border-muted-foreground pl-4 text-[17px] text-foreground">
            {answers[question.id]}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onTryAgain} disabled={busy} className={LARGE_SOLID_BUTTON}>
          {copy.tryAgain}
        </button>
        <button type="button" onClick={onChange} disabled={busy} className={TEXT_BUTTON}>
          {copy.change}
        </button>
      </div>
    </div>
  );
}
