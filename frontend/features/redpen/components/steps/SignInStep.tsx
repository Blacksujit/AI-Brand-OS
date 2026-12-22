"use client";

import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { firstPostsFree } from "@/features/auth/copy";
import { REDPEN_COPY, STEP_COPY } from "@/features/redpen/copy";
import { ACTION_ROW, LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { CodeEntry } from "@/features/redpen/components/CodeEntry";
import { ToldSheet } from "@/features/redpen/components/ToldSheet";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface SignInStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  draft: string;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  /** Free posts a new account gets. */
  free: number;
  signInHref: string;
  onChange: () => void;
  /** A Pro code needs no sign-in, so a buyer can enter it beside the sign-in link. */
  onCode: (code: string, onScreen: boolean) => void;
  /** Why the saved Pro code didn't count, if it didn't. */
  notice: ReactNode;
}

const copy = STEP_COPY.signIn;

/**
 * Sign-in halfway through a post (spec 038, canvas row 10). A next step, not a failure: no error box. The work is kept
 * in the tab, so after Google the visitor comes back to these same answers.
 */
export function SignInStep({ headingRef, draft, questions, answers, free, signInHref, onChange, onCode, notice }: SignInStepProps) {
  return (
    <div>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 max-w-[52ch] text-lg text-muted-foreground">
        {copy.body} {firstPostsFree(free)}
      </p>
      {notice}
      <ToldSheet title={STEP_COPY.asking.yourAnswers} draft={draft} questions={questions} answers={answers} />
      <div className={ACTION_ROW}>
        <a href={signInHref} className={`${LARGE_SOLID_BUTTON} w-full sm:w-auto`}>
          {copy.google}
        </a>
        <button type="button" onClick={onChange} className={TEXT_BUTTON}>
          {copy.change}
        </button>
        <CodeEntry onAccepted={onCode} label={REDPEN_COPY.codeSummary} fieldLabel={REDPEN_COPY.paywallCodeLabel} />
      </div>
    </div>
  );
}
