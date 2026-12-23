"use client";

import type { FormEvent, RefObject } from "react";
import { FIX_ANSWER_MAX, type FixQuestion } from "@/lib/fix/schema";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, LINE_INPUT, TEXT_BUTTON } from "@/features/redpen/styles";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface QuestionStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  question: FixQuestion;
  index: number;
  count: number;
  answer: string;
  onAnswer: (answer: string) => void;
  onNext: () => void;
  onSkip: () => void;
  /** Back to the question before this one; answers stay. */
  onBack: () => void;
  /** At least one answer has text (ADR-004): the server refuses a rewrite with none. */
  canWriteNow: boolean;
  onWrite: () => void;
  fallback: boolean;
  busy: boolean;
}

/** One question: the user's own phrase struck through, the question, one line to answer. */
export function QuestionStep(props: QuestionStepProps) {
  const { headingRef, question, index, count, answer, onAnswer, onNext, onSkip, onBack, canWriteNow, onWrite, fallback, busy } = props;
  const copy = STEP_COPY.question;
  const last = index === count - 1;
  const hasAnswerHere = answer.trim() !== "";
  // On the last question, "Write my post" needs at least one answer anywhere.
  const mainDisabled = busy || (last && !canWriteNow);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (mainDisabled) return;
    if (last) onWrite();
    else onNext();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      <p className="text-sm text-muted-foreground">
        <mark className="pen-strike text-foreground">&ldquo;{question.quote}&rdquo;</mark>
        <span className="ml-3">{copy.of(index + 1, count)}</span>
      </p>
      <div className="mt-3">
        <StepHeading headingRef={headingRef} size="question">
          <label htmlFor="step-answer">{question.ask}</label>
        </StepHeading>
      </div>
      <input
        id="step-answer"
        type="text"
        value={answer}
        maxLength={FIX_ANSWER_MAX}
        onChange={(event) => onAnswer(event.target.value)}
        placeholder={copy.placeholder}
        className={`${LINE_INPUT} mt-6 text-[19px]`}
      />
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={mainDisabled} className={LARGE_SOLID_BUTTON}>
          {last ? copy.write : copy.next}
        </button>
        {index > 0 && (
          <button type="button" onClick={onBack} disabled={busy} className={TEXT_BUTTON}>
            {copy.back}
          </button>
        )}
        {!last && (
          <button type="button" onClick={onSkip} disabled={busy} className={TEXT_BUTTON}>
            {copy.skip}
          </button>
        )}
        {last && !hasAnswerHere && canWriteNow && (
          <button type="button" onClick={onWrite} disabled={busy} className={TEXT_BUTTON}>
            {copy.skipAndWrite}
          </button>
        )}
        {!last && canWriteNow && (
          <button type="button" onClick={onWrite} disabled={busy} className={TEXT_BUTTON}>
            {copy.writeNow}
          </button>
        )}
      </div>
      {last && !canWriteNow && !hasAnswerHere && <p className="mt-3 text-sm text-muted-foreground">{copy.needOne}</p>}
      {fallback && <p className="mt-6 text-xs text-muted-foreground">{REDPEN_COPY.fallbackNote}</p>}
    </form>
  );
}
