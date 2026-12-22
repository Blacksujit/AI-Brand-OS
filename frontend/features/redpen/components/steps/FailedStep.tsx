"use client";

import type { ReactNode, RefObject } from "react";
import type { FixQuestion } from "@/lib/fix/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { CodeEntry } from "@/features/redpen/components/CodeEntry";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

interface FailedStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  questions: readonly FixQuestion[];
  answers: Readonly<Record<string, string>>;
  /** Null when the tab came back from Google without a session: the title already says what to do. */
  error: string | null;
  onTryAgain: () => void;
  onChange: () => void;
  busy: boolean;
  /** Set when the server wants Google sign-in first (401): the main action becomes this link. */
  signInHref?: string;
  /** A Pro code needs no sign-in, so a buyer can enter it beside the sign-in link. */
  onCode: (code: string, onScreen: boolean) => void;
  /** Why the saved Pro code didn't count, if it didn't. */
  notice: ReactNode;
}

/**
 * A rewrite that didn't happen after the answers were given: nothing is lost and no free post was used (ADR-007).
 * The work is kept in the tab, so after signing in the visitor comes back to these same answers.
 */
export function FailedStep({ headingRef, questions, answers, error, onTryAgain, onChange, busy, signInHref, onCode, notice }: FailedStepProps) {
  const copy = signInHref ? STEP_COPY.signIn : STEP_COPY.failed;
  const given = questions.filter((question) => (answers[question.id] ?? "").trim() !== "");
  return (
    <div className="max-w-2xl">
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">{copy.body}</p>
      {notice}
      {error !== null && (signInHref ? (
        // Asking to sign in is a next step, not a failure: no red (035 S2).
        <p role="status" className="mt-4 border border-foreground px-4 py-3 text-sm text-foreground">
          {error}
        </p>
      ) : (
        <p role="alert" className="mt-4 border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
          {error}
        </p>
      ))}
      <ul className="mt-6 space-y-2">
        {given.map((question) => (
          <li key={question.id} className="border-l-4 border-muted-foreground pl-4 text-[17px] text-foreground">
            {answers[question.id]}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {signInHref ? (
          <a href={signInHref} className={LARGE_SOLID_BUTTON}>
            {STEP_COPY.signIn.google}
          </a>
        ) : (
          <button type="button" onClick={onTryAgain} disabled={busy} className={LARGE_SOLID_BUTTON}>
            {STEP_COPY.failed.tryAgain}
          </button>
        )}
        <button type="button" onClick={onChange} disabled={busy} className={TEXT_BUTTON}>
          {copy.change}
        </button>
      </div>
      {signInHref && <CodeEntry onAccepted={onCode} />}
    </div>
  );
}
