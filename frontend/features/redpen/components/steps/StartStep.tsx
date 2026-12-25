"use client";

import { useState, type RefObject } from "react";
import { firstLine, HOME_COPY } from "@/features/home/copy";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT, JOURNEY_LINK, JOURNEY_SMALL } from "@/features/layout/styles";
import { CodeEntry } from "@/features/redpen/components/CodeEntry";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_OUTLINE_BUTTON } from "@/features/redpen/styles";
import { useDesk } from "@/features/layout/useDesk";
import { START_IDS, type StartId } from "@/lib/prompts/start";
import { startQuestions } from "@/lib/start/start";

interface StartStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onStart: (start: StartId) => void;
  /** What picking this card would throw away; asked about first. */
  lostBy: (start: StartId) => "post" | "answers" | null;
  /** The text that names the work still open in this tab. */
  open: string;
  onReturn: () => void;
  onDraft: () => void;
  /** The receipt sends buyers to this screen to enter their Pro code. */
  onCode: (code: string) => void;
}

const copy = STEP_COPY.start;

/** The first screen of /try (spec 039, "Start"): three ways in with nothing written yet, or a draft. */
export function StartStep({ headingRef, onStart, lostBy, open, onReturn, onDraft, onCode }: StartStepProps) {
  const [asked, setAsked] = useState<{ start: StartId; lost: "post" | "answers" } | null>(null);
  const pick = (start: StartId): void => {
    const lost = lostBy(start);
    if (lost) setAsked({ start, lost });
    else onStart(start);
  };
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
      <ul className="grid gap-3 desk:grid-cols-3 desk:gap-6">
        {START_IDS.map((start) => (
          <li key={start}>
            <button
              type="button"
              onClick={() => pick(start)}
              className="flex h-full w-full flex-col items-start border border-foreground bg-[var(--sheet)] p-4 text-left transition-colors hover:bg-background active:bg-[var(--hairline)] desk:min-h-[232px] desk:p-6"
            >
              <span className="block font-bold desk:text-2xl desk:leading-8">{copy.cards[start].title}</span>
              <span className={`block ${JOURNEY_SMALL}`}>{copy.cards[start].line}</span>
              {/* The room a tile has on a desk shows where it leads. */}
              <span className="mt-auto hidden pt-6 font-hand text-[28px] leading-8 text-[var(--pen)] desk:block">{startQuestions(start)[0]?.ask}</span>
            </button>
          </li>
        ))}
      </ul>
      {asked && (
        <div className="mt-4">
          <p role="alert" className={`break-words ${JOURNEY_ALERT}`}>{(asked.lost === "post" ? copy.finished : HOME_COPY.halfDone).line(firstLine(open))}</p>
          <div className="flex flex-wrap gap-x-6">
            <button type="button" onClick={onReturn} className={JOURNEY_LINK}>
              {asked.lost === "post" ? copy.finished.back : HOME_COPY.halfDone.finish}
            </button>
            <button type="button" onClick={() => onStart(asked.start)} className={JOURNEY_LINK}>
              {HOME_COPY.halfDone.replace}
            </button>
          </div>
        </div>
      )}
      {desk && <div className="mt-6">{draft}</div>}
      <div className="mt-4">
        <CodeEntry onAccepted={onCode} linkClass={JOURNEY_LINK} />
      </div>
    </JourneyScreen>
  );
}
