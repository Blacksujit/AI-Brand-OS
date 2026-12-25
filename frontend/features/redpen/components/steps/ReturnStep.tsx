"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/components/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { confirmSignIn, type ConfirmedSignIn } from "@/features/auth/account";
import { greetingOf, marginOf } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PenBoxes";
import { journeyBird } from "@/features/layout/bird";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_COLUMN, JOURNEY_HELP, JOURNEY_LINK, JOURNEY_SHEET_END } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { loadAccessCode } from "@/features/offer/accessCode";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";

interface ReturnStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  onWrite: () => void;
  onChange: () => void;
  /** Shown when the server does not confirm a session: the sign-in screen, with the same answers. */
  signedOut: ReactNode;
}

const copy = STEP_COPY.back;

interface KeptAnswersProps extends Pick<ReturnStepProps, "draft" | "questions" | "answers"> {
  desk: boolean;
  children: ReactNode;
}

/** Every answer, checked off by the bird. On its own, so the bird starts when the sheet appears, not while we check the sign-in. */
function KeptAnswers({ desk, draft, questions, answers, children }: KeptAnswersProps) {
  const noteRef = useRef<HTMLSpanElement>(null);
  const bird = useBirdScene<HTMLDivElement>({
    scene: "all-here",
    ...journeyBird(desk),
    load: () => (stage: BirdStage): Scene => ({ steps: noteRef.current ? stage.write(noteRef.current) : [] }),
  });
  return (
    <ToldSheet
      draft={draft}
      questions={questions}
      answers={answers}
      sheetRef={bird.stageRef}
      overlay={
        <>
          <span
            ref={noteRef}
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-4 right-6 font-hand text-[32px] leading-10 text-[var(--pen)] desk:bottom-8 desk:right-8 desk:text-[40px] ${bird.phase === "off" ? "" : "opacity-0"}`}
          >
            {copy.allHere}
          </span>
          <BirdLayer layerRef={bird.layerRef} />
        </>
      }
    >
      {children}
    </ToldSheet>
  );
}

/**
 * Back from Google halfway through a post (spec 038, canvas row 13): a welcome and every answer kept. Writing waits for
 * a tap, because it uses a free post.
 */
export function ReturnStep({ headingRef, draft, questions, answers, onWrite, onChange, signedOut }: ReturnStepProps) {
  const desk = useDesk();
  const [session, setSession] = useState<ConfirmedSignIn | null>(null);

  useEffect(() => {
    let live = true;
    confirmSignIn(fetch, loadAccessCode()).then((next) => live && setSession(next));
    return () => {
      live = false;
    };
  }, []);

  if (session === null) {
    return (
      <div className={`journey min-h-[calc(100dvh-61px)] ${JOURNEY_COLUMN}`}>
        <p role="status" className="pt-6 text-lg leading-6 text-muted-foreground desk:pt-12">
          {copy.checking}
        </p>
      </div>
    );
  }
  if (!session.signedIn) return signedOut;

  const { allowance } = session;
  const margin = marginOf(allowance);
  const actions = (
    <JourneyActions
      button={
        <button type="button" onClick={onWrite} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {copy.write}
        </button>
      }
      links={
        <button type="button" onClick={onChange} className={JOURNEY_LINK}>
          {copy.change}
        </button>
      }
    />
  );
  return (
    <JourneyScreen headingRef={headingRef} note={greetingOf(session.firstName, true)} title={copy.title} dock={!desk && actions}>
      <KeptAnswers desk={desk} draft={draft} questions={questions} answers={answers}>
        {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
      </KeptAnswers>
      <p className={JOURNEY_HELP}>{copy.sub}</p>
      {margin.kind === "free" && allowance?.plan === "free" && allowance.remaining > 0 && (
        <div className="mt-6 flex items-center gap-4">
          <PenBoxes margin={margin} small />
          <p>
            <strong>{copy.left(allowance.remaining)}</strong>{" "}
            <span className="text-muted-foreground">{copy.uses(allowance.remaining, allowance.limit)}</span>
          </p>
        </div>
      )}
    </JourneyScreen>
  );
}
