"use client";

import type { RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface WaitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Which request is running. */
  kind: "questions" | "rewrite";
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  slow: boolean;
}

/** A wait that shows the visitor's own words, so nothing looks lost; says so plainly when it runs long. */
export function WaitStep({ headingRef, kind, draft, questions, answers, slow }: WaitStepProps) {
  const copy = STEP_COPY.asking;
  const given = questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
  return (
    <div className="max-w-3xl">
      <StepHeading headingRef={headingRef}>{kind === "questions" ? copy.looking : copy.writing}</StepHeading>
      <p aria-live="polite" className="mt-4 text-lg text-muted-foreground">
        {kind === "questions" ? copy.lookingNote : copy.writingNote}
        {slow && <span className="ml-2 text-foreground">{copy.slow}</span>}
      </p>
      <section className="mt-8">
        <h2 className="text-sm text-muted-foreground">{copy.yourDraft}</h2>
        <p className="mt-1 whitespace-pre-wrap border-l-4 border-muted-foreground pl-4 text-[17px] text-foreground">{draft}</p>
      </section>
      {kind === "rewrite" && given.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm text-muted-foreground">{copy.yourAnswers}</h2>
          <ul className="mt-1 space-y-2">
            {given.map((question) => (
              <li key={question.id} className="text-[17px] text-foreground">
                {answers[question.id]}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
