"use client";

import { useRef, type FormEvent, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { marginNote } from "@/features/bird/marginNote";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { journeyBird } from "@/features/layout/bird";
import { JourneyActions } from "@/features/layout/JourneyActions";
import { JourneyScreen, JourneySection } from "@/features/layout/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK, JOURNEY_SHEET, JOURNEY_SHEET_END, JOURNEY_SMALL } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { quoteContext } from "@/lib/fix/quoteContext";
import { FIX_ANSWER_MAX, type FixQuestion } from "@/lib/fix/schema";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, SHEET_LINE_INPUT } from "@/features/redpen/styles";
import { answered, ToldSheet } from "@/features/redpen/components/ToldSheet";

interface QuestionStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** The draft the questions were asked about. */
  draft: string;
  questions: readonly FixQuestion[];
  question: FixQuestion;
  index: number;
  answers: Readonly<Record<string, string>>;
  onAnswer: (answer: string) => void;
  onNext: () => void;
  onSkip: () => void;
  /** Back to the question before this one; answers stay. */
  onBack: () => void;
  /** At least one answer has text (ADR-004): the server refuses a rewrite with none. */
  canWriteNow: boolean;
  /** Words a start card's answers still need together; 0 with a draft. */
  wordsToGo: number;
  onWrite: () => void;
  fallback: boolean;
  busy: boolean;
}

/** The longest question that still fits one headline line on a 320px phone. */
const ONE_LINE = 17;
/** Past this a question takes the smaller size, or it would push the answer line off a laptop screen. */
const FEW_LINES = 90;

/** One question (spec 039, "Tell"): their own sentence with the phrase struck, one line to answer, and what they said so far. */
export function QuestionStep(props: QuestionStepProps) {
  const { headingRef, draft, questions, question, index, answers, onAnswer, onNext, onSkip, onBack, canWriteNow, wordsToGo, onWrite, fallback, busy } = props;
  const copy = STEP_COPY.question;
  const desk = useDesk();
  const count = questions.length;
  const answer = answers[question.id] ?? "";
  const earlier = questions.slice(0, index);
  // From a start card there is no draft, so nothing to quote or strike.
  const line = question.quote ? quoteContext(draft, question.quote) : null;
  const last = index === count - 1;
  const quoteRef = useRef<HTMLElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const bird = useBirdScene<HTMLDivElement>({
    scene: question.id,
    // It stays on the sheet between questions.
    perched: index > 0,
    ...journeyBird(desk),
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

  const actions = (
    <JourneyActions
      button={
        <button type="submit" disabled={mainDisabled} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {last ? copy.write : copy.next}
        </button>
      }
      links={
        <>
          {index > 0 && (
            <button type="button" onClick={onBack} disabled={busy} className={JOURNEY_LINK}>
              {copy.back}
            </button>
          )}
          {!last && (
            <button type="button" onClick={onSkip} disabled={busy} className={JOURNEY_LINK}>
              {copy.skip}
            </button>
          )}
          {last && !hasAnswerHere && canWriteNow && (
            <button type="button" onClick={onWrite} disabled={busy} className={JOURNEY_LINK}>
              {copy.skipAndWrite}
            </button>
          )}
          {!last && canWriteNow && (
            <button type="button" onClick={onWrite} disabled={busy} className={JOURNEY_LINK}>
              {copy.writeNow}
            </button>
          )}
        </>
      }
    />
  );

  return (
    <form onSubmit={submit}>
      <JourneyScreen
        headingRef={headingRef}
        title={<label htmlFor="step-answer">{question.ask}</label>}
        longTitle={question.ask.length > FEW_LINES ? "very" : question.ask.length > ONE_LINE}
        progress={
          <>
            <p className={JOURNEY_SMALL}>{copy.of(index + 1, count)}</p>
            <div aria-hidden="true" className="flex gap-2">
              {questions.map((each, i) => (
                <span key={each.id} className={`h-1 w-8 ${i <= index ? "bg-foreground" : "bg-[var(--hairline)]"}`} />
              ))}
            </div>
          </>
        }
        dock={!desk && actions}
        aside={
          desk && (draft !== "" || answered(earlier, answers).length > 0) && (
            <JourneySection title={copy.soFar}>
              <ToldSheet draft={draft} questions={earlier} answers={answers} />
            </JourneySection>
          )
        }
      >
        <div ref={bird.stageRef} className={`relative ${JOURNEY_SHEET}`}>
          <BirdLayer layerRef={bird.layerRef} />
          {line && (
            <>
              <p className="break-words">
                {line.before}
                <mark ref={quoteRef} className={`bg-transparent text-foreground ${plain ? "pen-strike-bare" : ""}`}>
                  {line.quote}
                </mark>
                {line.after}
              </p>
              {/* A scribble under their sentence. The headline says it in full. */}
              <p
                ref={noteRef}
                aria-hidden="true"
                className={`ml-auto mr-4 mt-2 w-fit font-hand text-[32px] leading-10 text-[var(--pen)] ${plain ? "" : "opacity-0"}`}
              >
                {marginNote(question.ask)}
              </p>
            </>
          )}
          <input
            id="step-answer"
            type="text"
            value={answer}
            maxLength={FIX_ANSWER_MAX}
            onChange={(event) => onAnswer(event.target.value)}
            aria-describedby="step-answer-help"
            className={SHEET_LINE_INPUT}
          />
          {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
        </div>
        <p id="step-answer-help" className={JOURNEY_HELP}>
          {last && wordsToGo > 0 ? copy.needWords(wordsToGo) : last && !canWriteNow && !hasAnswerHere ? copy.needOne : copy.oneLine}
        </p>
        {fallback && <p className={`mt-2 ${JOURNEY_SMALL}`}>{REDPEN_COPY.fallbackNote}</p>}
        {!desk && answered(earlier, answers).length > 0 && (
          <JourneySection title={copy.soFar}>
            <ToldSheet questions={earlier} answers={answers} />
          </JourneySection>
        )}
      </JourneyScreen>
    </form>
  );
}
