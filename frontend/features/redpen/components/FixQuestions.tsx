"use client";

import type { FormEvent } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { hasLongAnswer } from "@/lib/flow/reducer";
import { AnswerField } from "@/features/redpen/components/AnswerField";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { OUTLINE_BUTTON, SOLID_BUTTON } from "@/features/redpen/styles";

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
}: FixQuestionsProps) {
  const hasAnswer = questions.some((question) => (answers[question.id] ?? "").trim().length > 0);
  const canSubmit = hasAnswer && !hasLongAnswer(answers) && talkingAt === null;

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (canSubmit) onSubmit();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      <h3 className="text-2xl font-extrabold text-foreground">{REDPEN_COPY.askingTitle}</h3>
      <p className="mt-2 text-muted-foreground">{REDPEN_COPY.askingBody}</p>

      <ol className="mt-8 space-y-8">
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
          {REDPEN_COPY.rewriteButton}
        </button>
        {!hasAnswer && <p className="text-sm text-muted-foreground">{REDPEN_COPY.needOneAnswer}</p>}
      </div>
      {fallback && <p className="mt-4 text-xs text-muted-foreground">{REDPEN_COPY.fallbackNote}</p>}
    </form>
  );
}
