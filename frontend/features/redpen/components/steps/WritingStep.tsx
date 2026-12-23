"use client";

import type { RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { StageLine } from "@/features/redpen/components/StageLine";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface WritingStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  slow: boolean;
}

const copy = STEP_COPY.asking;
const BLANK_LINES = [0, 1, 2] as const;

/** The post being written (spec 038, canvas row 14): a blank sheet, and under it everything it is being written from. */
export function WritingStep({ headingRef, draft, questions, answers, slow }: WritingStepProps) {
  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.writing}</StepHeading>
      <p aria-live="polite" className="mt-4 max-w-[52ch] text-lg text-muted-foreground">
        {copy.writingNote}
        {slow && (
          <>
            {" "}
            <span className="font-bold text-foreground">{copy.slow}</span> {copy.slowSafe}
          </>
        )}
      </p>
      <div className="mt-8 max-w-[800px] border border-foreground bg-[var(--sheet)] px-5 pb-5 sm:px-10">
        <div aria-hidden>
          {BLANK_LINES.map((line) => (
            <div key={line} className="h-[52px] border-b border-[var(--hairline)]" />
          ))}
        </div>
        <div className="mt-5 font-bold">
          <StageLine stages={STEP_COPY.pipeline.rewrite} />
        </div>
      </div>
      <ToldSheet title={copy.yourAnswers} draft={draft} questions={questions} answers={answers} wordsOnly />
    </div>
  );
}
