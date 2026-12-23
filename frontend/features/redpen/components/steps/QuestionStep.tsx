"use client";

import { useRef, type FormEvent, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { marginNote } from "@/features/bird/marginNote";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { quoteContext } from "@/lib/fix/quoteContext";
import { FIX_ANSWER_MAX, type FixQuestion } from "@/lib/fix/schema";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, LARGE_SOLID_BUTTON, SHEET_LINE_INPUT, TEXT_BUTTON } from "@/features/redpen/styles";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface QuestionStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The draft the questions were asked about. */
  draft: string;
  question: FixQuestion;
  /** The question before this one with its answer; null on the first question, or when it was skipped. */
  previous: { ask: string; answer: string } | null;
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

/** One question on a sheet: their last answer, their own sentence with the phrase struck, the question, one line to answer. */
export function QuestionStep(props: QuestionStepProps) {
  const { headingRef, draft, question, previous, index, count, answer, onAnswer, onNext, onSkip, onBack, canWriteNow, onWrite, fallback, busy } = props;
  const copy = STEP_COPY.question;
  const line = quoteContext(draft, question.quote);
  const last = index === count - 1;
  const quoteRef = useRef<HTMLElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const bird = useBirdScene<HTMLDivElement>({
    scene: question.id,
    // It stays on the sheet between questions.
    perched: index > 0,
    load: () => (stage: BirdStage): Scene => ({
      steps: [
        ...(quoteRef.current ? stage.strike(stage.lines(quoteRef.current)) : []),
        ...(noteRef.current ? stage.write(noteRef.current) : []),
      ],
    }),
  });
  const plain = bird.phase === "off";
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
    <form onSubmit={submit}>
      <div ref={bird.stageRef} className="relative mt-11 border border-foreground bg-[var(--sheet)] px-5 py-6 sm:mt-12 sm:px-11 sm:py-9">
        <BirdLayer layerRef={bird.layerRef} />
        <p className="text-muted-foreground">{copy.of(index + 1, count)}</p>
        {previous && (
          <dl className="mt-4 border-y border-[var(--hairline)] py-4">
            <dt className="text-muted-foreground">{previous.ask}</dt>
            <dd className="mt-0.5 line-clamp-4 break-words text-lg font-bold leading-snug text-foreground">{previous.answer}</dd>
          </dl>
        )}
        <p className="mt-5 break-words text-lg text-foreground sm:text-[21px]">
          {line.before}
          <mark ref={quoteRef} className={`bg-transparent text-foreground ${plain ? "pen-strike-bare" : ""}`}>{line.quote}</mark>
          {line.after}
        </p>
        {/* A scribble beside the question below, which says it in full. */}
        <p
          ref={noteRef}
          aria-hidden="true"
          className={`ml-6 mt-3 w-fit font-hand text-[38px] leading-none text-[var(--pen)] sm:ml-28 sm:text-[46px] ${plain ? "" : "opacity-0"}`}
        >
          {marginNote(question.ask)}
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
          className={`${SHEET_LINE_INPUT} mt-5`}
        />
      </div>
      <div className={ACTION_ROW}>
        <button type="submit" disabled={mainDisabled} className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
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
      {fallback && <p className="mt-6 text-sm text-muted-foreground">{REDPEN_COPY.fallbackNote}</p>}
    </form>
  );
}
