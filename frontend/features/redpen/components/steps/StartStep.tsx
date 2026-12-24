"use client";

import type { RefObject } from "react";
import { JourneyScreen } from "@/features/layout/JourneyScreen";
import { JOURNEY_SMALL } from "@/features/layout/styles";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_OUTLINE_BUTTON } from "@/features/redpen/styles";
import { useDesk } from "@/features/layout/useDesk";
import { START_IDS, type StartId } from "@/lib/prompts/start";

interface StartStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onStart: (start: StartId) => void;
  onDraft: () => void;
}

const copy = STEP_COPY.start;

/** The first screen of /try (spec 039, "Start"): three ways in with nothing written yet, or a draft. */
export function StartStep({ headingRef, onStart, onDraft }: StartStepProps) {
  const desk = useDesk();
  const draft = (
    <button type="button" onClick={onDraft} className={`${LARGE_OUTLINE_BUTTON} w-full desk:w-auto`}>
      {copy.haveDraft}
    </button>
  );
  return (
    <JourneyScreen
      headingRef={headingRef}
      title={copy.title}
      bird
      perch={<p className="self-end pb-2 font-hand text-[32px] leading-10 text-[var(--pen)] desk:hidden">{copy.pickOne}</p>}
      dock={!desk && draft}
    >
      <ul className="grid gap-2 desk:gap-4">
        {START_IDS.map((start) => (
          <li key={start}>
            <button
              type="button"
              onClick={() => onStart(start)}
              className="block w-full border border-foreground bg-[var(--sheet)] p-4 text-left transition-colors hover:bg-background active:bg-[var(--hairline)] desk:p-6"
            >
              <span className="block font-bold desk:text-2xl desk:leading-8">{copy.cards[start].title}</span>
              <span className={`block ${JOURNEY_SMALL}`}>{copy.cards[start].line}</span>
            </button>
          </li>
        ))}
      </ul>
      {desk && <div className="mt-6">{draft}</div>}
    </JourneyScreen>
  );
}
