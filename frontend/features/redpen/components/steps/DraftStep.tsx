"use client";

import type { FormEvent, RefObject } from "react";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { DraftProblemNote, DraftSubmit } from "@/features/home/components/DraftSubmit";
import { useDraftProblem } from "@/features/home/useDraftProblem";
import { STEP_COPY } from "@/features/redpen/copy";
import { INK_ALERT } from "@/features/redpen/styles";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { useEffect, useState } from "react";
import { StepHeading } from "@/features/redpen/components/steps/StepHeading";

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

/** Paste the draft; the red pen marks it as it goes in. "Mark my draft" sends it to be scored. */
export function DraftStep({ headingRef, inputRef, post, onEdit, onPaste, busy, error }: DraftStepProps) {
  const copy = STEP_COPY.draft;
  const { problem, ready } = useDraftProblem(post, inputRef);
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (ready()) onPaste();
  }
  return (
    <form onSubmit={submit}>
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 max-w-[52ch] text-pretty text-lg text-muted-foreground">{copy.sub}</p>
      <div className="mt-8">
        <LivePenInput
          id="roast-post"
          inputRef={inputRef}
          value={post}
          onChange={onEdit}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={copy.placeholder}
          label={copy.label}
          problemId={problem ? PROBLEM_ID : undefined}
        />
      </div>
      <DraftProblemNote id={PROBLEM_ID} problem={problem} />
      {error && !problem && (
        <p role="alert" className={`mt-4 ${INK_ALERT}`}>
          {error}
        </p>
      )}
      <div className="mt-6">
        <DraftSubmit label={busy ? copy.pasting : copy.paste} problem={problem} busy={busy} />
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-sm text-muted-foreground">
        {busy && <SlowNote text={copy.pastingSlow} />}
      </p>
    </form>
  );
}

const SLOW_AFTER_MS = 6_000;

/** Appears only when the wait runs long, so a quick answer shows nothing extra. */
function SlowNote({ text }: { text: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return late ? <>{text}</> : null;
}
