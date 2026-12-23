"use client";

import { useRef, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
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
/** How far each line of the page runs. */
const LINES = ["w-[92%]", "w-[78%]", "w-[58%]"] as const;

/** The post being written (spec 038, canvas row 14): the bird fills a sheet, and under it everything it is being written from. */
export function WritingStep({ headingRef, draft, questions, answers, slow }: WritingStepProps) {
  const linesRef = useRef<HTMLDivElement>(null);
  const bird = useBirdScene<HTMLDivElement>({
    scene: "writing",
    load: () => (stage: BirdStage): Scene => ({
      steps: [...(linesRef.current?.children ?? [])].flatMap((line, index) => stage.scribble(stage.box(line), index + 1)),
    }),
  });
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
      <div
        ref={bird.stageRef}
        className="relative mt-[84px] max-w-[760px] border border-foreground bg-[var(--sheet)] px-5 pb-[18px] pt-[26px] sm:mt-[92px] sm:px-10 sm:pb-6 sm:pt-9"
      >
        <BirdLayer layerRef={bird.layerRef} />
        <div ref={linesRef} aria-hidden="true">
          {LINES.map((width) => (
            <div key={width} className={`mb-[18px] h-[34px] sm:mb-[22px] sm:h-[42px] ${width} ${bird.phase === "off" ? "border-b border-[var(--hairline)]" : ""}`} />
          ))}
        </div>
        <div className="border-t border-[var(--hairline)] pt-3.5 font-bold">
          <StageLine stages={STEP_COPY.pipeline.rewrite} />
        </div>
      </div>
      <ToldSheet title={copy.yourAnswers} draft={draft} questions={questions} answers={answers} wordsOnly />
    </div>
  );
}
