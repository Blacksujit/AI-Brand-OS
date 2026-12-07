"use client";

import type { FormEvent } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { hasLongAnswer } from "@/lib/flow/reducer";
import { AnswerField } from "@/features/redpen/components/AnswerField";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/styles";
import { TALK_COPY } from "@/features/talk/copy";

interface FixQuestionsProps {
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  onAnswer: (id: string, answer: string) => void;
  /** A recorded answer, to add to what is typed. */
  onSpokenAnswer: (id: string, text: string) => void;
  /** Which question is being answered aloud, or null when that ends. Must be stable. */
  onTalking: (id: string | null) => void;
  /** The one recording on the page, if any: a question's id, or something else. */
  talkingAt: string | null;
  onSubmit: () => void;
  /** A request is in flight. */
  busy: boolean;
  /** True when the questions are the deterministic fallback rather than the model's. */
  fallback: boolean;
  /** Another button is the main one now: "Post it", or "See Pro" in the open panel. */
  quiet: boolean;
  /** The post was spoken: answers are optional, and the questions may still be coming or be missing (spec 006 ADR-009). */
  spoken?: { pending: boolean; missing: boolean };
}

/** Interview cards: the user's own vague phrase, struck in red, then one question and a one-line answer on a rule. */
export function FixQuestions({
  questions,
  answers,
  onAnswer,
  onSpokenAnswer,
  onTalking,
  talkingAt,
  onSubmit,
  busy,
  fallback,
  quiet,
  spoken,
}: FixQuestionsProps) {
  const hasAnswer = questions.some((question) => (answers[question.id] ?? "").trim().length > 0);
  const needsAnswer = !spoken && !hasAnswer;
  const canSubmit = !needsAnswer && !hasLongAnswer(answers) && talkingAt === null;

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (canSubmit) onSubmit();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      {spoken && (
        <p role="status" className={questions.length > 0 ? "sr-only" : "text-muted-foreground"}>
          {spoken.pending && TALK_COPY.questionsPending}
          {spoken.missing && TALK_COPY.questionsMissing}
          {questions.length > 0 && TALK_COPY.questionsReady}
        </p>
      )}
      {questions.length > 0 && (
        <>
          <h3 className="text-2xl font-extrabold text-foreground">
            {spoken ? TALK_COPY.questionsTitle : REDPEN_COPY.askingTitle}
          </h3>
          <p className="mt-2 text-muted-foreground">{spoken ? TALK_COPY.questionsBody : REDPEN_COPY.askingBody}</p>
        </>
      )}

      <ol className={questions.length > 0 ? "mt-8 space-y-8" : "hidden"}>
        {questions.map((question, index) => (
          // Not the id alone: new questions reuse ids, and a recording that failed must not answer another question.
          <li key={`${question.id} ${question.quote} ${question.ask}`}>
            <p className="text-sm text-muted-foreground">
              <mark className="pen-strike text-foreground" style={{ animationDelay: `${index * 180}ms` }}>
                &ldquo;{question.quote}&rdquo;
              </mark>
            </p>
            <AnswerField
              question={question}
              answer={answers[question.id] ?? ""}
              onAnswer={onAnswer}
              onSpokenAnswer={onSpokenAnswer}
              onTalking={onTalking}
              talkDisabled={busy || (talkingAt !== null && talkingAt !== question.id)}
            />
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || !canSubmit} className={quiet ? OUTLINE_BUTTON : `${SOLID_BUTTON} text-lg`}>
          {spoken ? TALK_COPY.writeButton : REDPEN_COPY.rewriteButton}
        </button>
        {needsAnswer && <p className="text-sm text-muted-foreground">{REDPEN_COPY.needOneAnswer}</p>}
      </div>
      {fallback && <p className="mt-4 text-xs text-muted-foreground">{REDPEN_COPY.fallbackNote}</p>}
    </form>
  );
}
