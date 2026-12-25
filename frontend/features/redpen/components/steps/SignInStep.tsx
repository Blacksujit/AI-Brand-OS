"use client";

import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { firstPostsFree } from "@/features/auth/copy";
import { JourneyActions } from "@/features/layout/components/JourneyActions";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_HELP, JOURNEY_LINK, JOURNEY_SHEET_END } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { CodeEntry } from "@/features/redpen/components/CodeEntry";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";

interface SignInStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  /** Free posts a new account gets. */
  free: number;
  signInHref: string;
  onChange: () => void;
  /** A Pro code needs no sign-in, so a buyer can enter it on this screen. */
  onCode: (code: string, onScreen: boolean) => void;
  /** Why the saved Pro code didn't count, if it didn't. */
  notice: ReactNode;
}

const copy = STEP_COPY.signIn;

/**
 * Sign-in halfway through a post (spec 039, "Keep"). A next step, not a failure: no error box. The work is kept
 * in the tab, so after Google the visitor comes back to these same answers.
 */
export function SignInStep({ headingRef, draft, questions, answers, free, signInHref, onChange, onCode, notice }: SignInStepProps) {
  const desk = useDesk();
  const actions = (
    <JourneyActions
      button={
        <a href={signInHref} className={`${LARGE_SOLID_BUTTON} w-full desk:w-auto`}>
          {copy.google}
        </a>
      }
      links={
        <button type="button" onClick={onChange} className={JOURNEY_LINK}>
          {copy.change}
        </button>
      }
    />
  );
  return (
    <JourneyScreen headingRef={headingRef} title={copy.title} bird dock={!desk && actions}>
      <ToldSheet draft={draft} questions={questions} answers={answers}>
        {desk && <div className={JOURNEY_SHEET_END}>{actions}</div>}
      </ToldSheet>
      <p className={JOURNEY_HELP}>
        {copy.body} {firstPostsFree(free)}
      </p>
      {notice}
      {/* Not in the dock: opened, it is a form. */}
      <div className="mt-4">
        <CodeEntry onAccepted={onCode} label={REDPEN_COPY.codeSummary} fieldLabel={REDPEN_COPY.paywallCodeLabel} linkClass={JOURNEY_LINK} />
      </div>
    </JourneyScreen>
  );
}
