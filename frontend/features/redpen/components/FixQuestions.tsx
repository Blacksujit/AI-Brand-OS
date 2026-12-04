"use client";

import type { FormEvent } from "react";
import { FIX_ANSWER_MAX, type FixQuestion } from "@/lib/fix/schema";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { SOLID_BUTTON } from "@/features/redpen/ui";

interface FixQuestionsProps {
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  onAnswer: (id: string, answer: string) => void;
  onSubmit: () => void;
  busy: boolean;
  /** True when the questions are the deterministic fallback rather than the model's. */
  fallback: boolean;
}

/** Interview cards: the user's own vague phrase, struck in red, then one question and a one-line answer on a rule. */
export function FixQuestions({ questions, answers, onAnswer, onSubmit, busy, fallback }: FixQuestionsProps) {
  const hasAnswer = questions.some((question) => (answers[question.id] ?? "").trim().length > 0);

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (hasAnswer) onSubmit();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      <h3 className="text-2xl font-extrabold text-foreground">{REDPEN_COPY.askingTitle}</h3>
      <p className="mt-2 text-muted-foreground">{REDPEN_COPY.askingBody}</p>

      <ol className="mt-8 space-y-8">
        {questions.map((question, index) => (
          <li key={question.id}>
            <p className="text-sm text-muted-foreground">
              <mark className="pen-strike text-foreground" style={{ animationDelay: `${index * 180}ms` }}>
                &ldquo;{question.quote}&rdquo;
              </mark>
            </p>
            <label htmlFor={`fix-answer-${question.id}`} className="mt-2 block text-lg font-semibold text-foreground">
              {question.ask}
            </label>
            <input
              id={`fix-answer-${question.id}`}
              type="text"
              value={answers[question.id] ?? ""}
              maxLength={FIX_ANSWER_MAX}
              onChange={(event) => onAnswer(question.id, event.target.value)}
              placeholder={REDPEN_COPY.answerPlaceholder}
              aria-label={`${REDPEN_COPY.answerLabel}: ${question.ask}`}
              className="mt-2 block w-full border-0 border-b border-[var(--paper-rule)] bg-transparent px-0 py-2 text-[17px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-0"
            />
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || !hasAnswer} className={`${SOLID_BUTTON} text-lg`}>
          {REDPEN_COPY.rewriteButton}
        </button>
        {!hasAnswer && <p className="text-sm text-muted-foreground">{REDPEN_COPY.needOneAnswer}</p>}
      </div>
      {fallback && <p className="mt-4 text-xs text-muted-foreground">{REDPEN_COPY.fallbackNote}</p>}
    </form>
  );
}
