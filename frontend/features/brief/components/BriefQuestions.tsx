"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { FIX_ANSWER_MAX } from "@/lib/fix/schema";
import { wordsMissing, type BriefQuestion } from "@/lib/brief/questions";
import { BRIEF_COPY } from "@/features/brief/copy";
import { LARGE_OUTLINE_BUTTON, LARGE_SOLID_BUTTON, TEXT_LINK } from "@/features/redpen/styles";

interface BriefQuestionsProps {
  questions: readonly BriefQuestion[];
  answers: Readonly<Record<string, string>>;
  onAnswer: (id: string, answer: string) => void;
  onSubmit: () => void;
  busy: boolean;
  hasVoice: boolean;
  /** Another button is the main one now: "Post it", or "See Pro" in the open panel. */
  quiet: boolean;
}

/** The three questions with room for a couple of lines each. The button waits until there is enough to write from. */
export function BriefQuestions({ questions, answers, onAnswer, onSubmit, busy, hasVoice, quiet }: BriefQuestionsProps) {
  const missing = wordsMissing(questions.map((question) => answers[question.id] ?? ""));

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (missing === 0) onSubmit();
  }

  return (
    <form onSubmit={submit} className="max-w-[752px]">
      <ol className="space-y-8">
        {questions.map((question) => (
          <li key={question.id}>
            <label htmlFor={`brief-${question.id}`} className="block text-lg font-semibold text-foreground">
              {question.ask}
            </label>
            <textarea
              id={`brief-${question.id}`}
              value={answers[question.id] ?? ""}
              maxLength={FIX_ANSWER_MAX}
              rows={3}
              onChange={(event) => onAnswer(question.id, event.target.value)}
              placeholder={BRIEF_COPY.placeholder}
              className="mt-2 block w-full resize-y border border-muted-foreground bg-[var(--sheet)] px-4 py-3 text-lg text-foreground placeholder:text-muted-foreground focus:border-foreground"
            />
          </li>
        ))}
      </ol>

      <p className="mt-4 text-base text-muted-foreground">
        {BRIEF_COPY.privacyNote}{" "}
        <Link href="/legal/privacy" className={TEXT_LINK}>
          {BRIEF_COPY.privacyLink}
        </Link>
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || missing > 0} className={`${quiet ? LARGE_OUTLINE_BUTTON : LARGE_SOLID_BUTTON} shrink-0`}>
          {BRIEF_COPY.button}
        </button>
        <p className="text-base text-muted-foreground">{missing > 0 ? BRIEF_COPY.moreWords(missing) : BRIEF_COPY.cost}</p>
      </div>
      <p className="mt-3 text-base text-muted-foreground">{hasVoice ? BRIEF_COPY.voiceReady : BRIEF_COPY.noVoice}</p>
    </form>
  );
}
