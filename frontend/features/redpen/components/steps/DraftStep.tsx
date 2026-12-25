"use client";

import type { FormEvent, RefObject } from "react";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { JourneyScreen } from "@/features/layout/components/JourneyScreen";
import { JOURNEY_ALERT } from "@/features/layout/styles";
import { useDesk } from "@/features/layout/useDesk";
import { STEP_COPY } from "@/features/redpen/copy";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { StepPerch } from "@/features/redpen/components/steps/StepPerch";

interface DraftStepProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  post: string;
  onEdit: (text: string) => void;
  onPaste: () => void;
  busy: boolean;
  error: string | null;
}

const PROBLEM_ID = "roast-post-problem";
const copy = STEP_COPY.draft;

/** Paste the draft; the red pen marks it as it goes in. "Mark my draft" sends it to be scored. */
export function DraftStep({ headingRef, inputRef, post, onEdit, onPaste, busy, error }: DraftStepProps) {
  const desk = useDesk();
  const { problem, ready } = useDraftProblem(post, inputRef);
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (ready()) onPaste();
  }
  const actions = (
    <>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {error && !problem && (
        <p role="alert" className={`mb-4 ${JOURNEY_ALERT}`}>
          {error}
        </p>
      )}
      <DraftSubmit label={copy.paste} problem={problem} busy={busy} />
    </>
  );
  return (
    <form onSubmit={submit} noValidate>
      <JourneyScreen headingRef={headingRef} title={copy.title} perch={<StepPerch>{copy.sub}</StepPerch>} dock={!desk && actions}>
        <LivePenInput
          id="roast-post"
          look="sheet"
          inputRef={inputRef}
          value={post}
          onChange={onEdit}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={copy.placeholder}
          label={copy.label}
          problemId={problem ? PROBLEM_ID : undefined}
        />
        {desk && <div className="mt-6">{actions}</div>}
      </JourneyScreen>
    </form>
  );
}
