"use client";

import { useMemo, type RefObject } from "react";
import { slopReport } from "@/lib/roast/score";
import { markablePhrases } from "@/lib/roast/markup";
import { MarkedPost } from "@/features/roast/components/MarkedPost";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { usePipelineStage } from "@/features/redpen/usePipelineStage";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface WaitStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Which request is running. */
  kind: "roast" | "questions" | "rewrite";
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  slow: boolean;
}

/** A wait that shows the visitor's own words, so nothing looks lost; says so plainly when it runs long. */
export function WaitStep({ headingRef, kind, draft, questions, answers, slow }: WaitStepProps) {
  const copy = STEP_COPY.asking;
  const stages = STEP_COPY.pipeline[kind];
  const stage = usePipelineStage(stages.length);
  const title = kind === "roast" ? STEP_COPY.roasting.title : kind === "questions" ? copy.looking : copy.writing;
  const note = kind === "roast" ? STEP_COPY.roasting.note : kind === "questions" ? copy.lookingNote : copy.writingNote;
  // The quick rule check runs in the browser, so the pen can strike the stock phrases before the full read lands.
  const phrases = useMemo(() => (kind === "roast" ? markablePhrases(slopReport(draft.trim()).signals) : []), [kind, draft]);
  const given = questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
  return (
    <div className="max-w-3xl">
      <StepHeading headingRef={headingRef}>{title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">
        {note}
        {slow && <span className="ml-2 text-foreground">{copy.slow}</span>}
      </p>
      <ol role="status" aria-live="polite" className="mt-6 space-y-2" aria-label="What is happening">
        {stages.map((label, index) => (
          <li
            key={label}
            aria-current={index === stage ? "step" : undefined}
            className={index === stage ? "flex items-center gap-3 text-lg text-foreground" : "hidden"}
          >
            <span aria-hidden className="wait-pen inline-block h-[3px] w-10 bg-[var(--pen)]" />
            {label}
          </li>
        ))}
      </ol>
      <section className="mt-8">
        <h2 className="text-sm text-muted-foreground">{kind === "roast" ? STEP_COPY.roasting.early : copy.yourDraft}</h2>
        {kind === "roast" ? (
          <div className="mt-2">
            <MarkedPost text={draft} phrases={phrases} />
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap border-l-4 border-muted-foreground pl-4 text-[17px] text-foreground">{draft}</p>
        )}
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
