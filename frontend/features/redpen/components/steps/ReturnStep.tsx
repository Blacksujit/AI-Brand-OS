"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import { confirmSignIn, type ConfirmedSignIn } from "@/features/auth/account";
import { greetingOf, marginOf } from "@/features/home/copy";
import { PenBoxes } from "@/features/home/components/PlanMargin";
import { loadAccessCode } from "@/features/offer/accessCode";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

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

/** Every answer, checked off by the bird. On its own, so the bird starts when the sheet appears, not while we check the sign-in. */
function KeptAnswers({ draft, questions, answers }: Pick<ReturnStepProps, "draft" | "questions" | "answers">) {
  const noteRef = useRef<HTMLSpanElement>(null);
  const bird = useBirdScene<HTMLElement>({
    scene: "all-here",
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
            className={`pointer-events-none absolute bottom-4 left-[130px] font-hand text-[36px] leading-none text-[var(--pen)] sm:bottom-6 sm:left-auto sm:right-12 sm:text-[44px] ${bird.phase === "off" ? "" : "opacity-0"}`}
          >
            {copy.allHere}
          </span>
          <BirdLayer layerRef={bird.layerRef} />
        </>
      }
    />
  );
}

/**
 * Back from Google halfway through a post (spec 038, canvas row 13): a welcome and every answer kept. Writing waits for
 * a tap, because it uses a free post.
 */
export function ReturnStep({ headingRef, draft, questions, answers, onWrite, onChange, signedOut }: ReturnStepProps) {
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
      <p role="status" className="min-h-[60vh] text-lg text-muted-foreground">
        {copy.checking}
      </p>
    );
  }
  if (!session.signedIn) return signedOut;

  const { allowance } = session;
  const margin = marginOf(allowance);
  return (
    <div>
      <p className="mb-2 font-hand text-3xl text-[var(--pen)]">{greetingOf(session.firstName, true)}</p>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">{copy.sub}</p>

      <KeptAnswers draft={draft} questions={questions} answers={answers} />

      {margin.kind === "free" && allowance?.plan === "free" && allowance.remaining > 0 && (
        <div className="mt-6 flex items-center gap-4">
          <PenBoxes margin={margin} small />
          <p className="text-foreground">
            <strong>{copy.left(allowance.remaining)}</strong>{" "}
            <span className="text-muted-foreground">{copy.uses(allowance.remaining, allowance.limit)}</span>
          </p>
        </div>
      )}

      <div className={ACTION_ROW}>
        <button type="button" onClick={onWrite} className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {copy.write}
        </button>
        <button type="button" onClick={onChange} className={TEXT_BUTTON}>
          {copy.change}
        </button>
      </div>
    </div>
  );
}
