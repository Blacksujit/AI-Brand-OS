"use client";

import { useRef, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/components/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { journeyBird } from "@/features/layout/bird";
import { JourneyScreen, JourneySection } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_SHEET } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { StageLine } from "@/features/redpen/components/StageLine";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";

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

/** The post being written (spec 038, canvas row 14): the bird fills a sheet, beside everything it is being written from. */
export function WritingStep({ headingRef, draft, questions, answers, slow }: WritingStepProps) {
  const desk = useDesk();
  const linesRef = useRef<HTMLDivElement>(null);
  const bird = useBirdScene<HTMLDivElement>({
    scene: "writing",
    ...journeyBird(desk),
    load: () => (stage: BirdStage): Scene => ({
      steps: [...(linesRef.current?.children ?? [])].flatMap((line, index) => stage.scribble(stage.box(line), index + 1)),
    }),
  });
  const told = (
    <JourneySection title={copy.yourAnswers}>
      <ToldSheet draft={draft} questions={questions} answers={answers} wordsOnly />
    </JourneySection>
  );
  return (
    <JourneyScreen headingRef={headingRef} note={copy.writingNote} title={copy.writing} aside={desk && told}>
      <div ref={bird.stageRef} className={`relative ${JOURNEY_SHEET}`}>
        <BirdLayer layerRef={bird.layerRef} />
        <div ref={linesRef} aria-hidden="true" className="flex flex-col gap-4 pb-4 pt-2 desk:gap-6 desk:pb-8">
          {LINES.map((width) => (
            <div key={width} className={`h-8 desk:h-10 ${width} ${bird.phase === "off" ? "border-b border-[var(--hairline)]" : ""}`} />
          ))}
        </div>
        <div className="border-t border-[var(--hairline)] pt-4 font-bold">
          <StageLine stages={STEP_COPY.pipeline.rewrite} />
        </div>
      </div>
      <div aria-live="polite">
        {slow && (
          <p className={JOURNEY_HELP}>
            <span className="font-bold text-foreground">{copy.slow}</span> {copy.slowSafe}
          </p>
        )}
      </div>
      {!desk && told}
    </JourneyScreen>
  );
}
