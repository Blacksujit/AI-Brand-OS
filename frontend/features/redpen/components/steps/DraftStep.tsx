"use client";

import type { FormEvent, RefObject } from "react";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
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

/** Paste the draft; the red pen marks it as it goes in. "Paste" sends it to be scored. */
export function DraftStep({ headingRef, inputRef, post, onEdit, onPaste, busy, error }: DraftStepProps) {
  const copy = STEP_COPY.draft;
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onPaste();
  }
  return (
    <form onSubmit={submit} className="max-w-3xl">
      <StepHeading headingRef={headingRef}>{copy.title}</StepHeading>
      <p className="mt-4 text-lg text-muted-foreground">{copy.sub}</p>
      <div className="mt-8">
        <LivePenInput
          id="roast-post"
          inputRef={inputRef}
          value={post}
          onChange={onEdit}
          maxLength={ROAST_LIMITS.postMax}
          placeholder={copy.placeholder}
          label={copy.label}
        />
      </div>
      {error && (
        <p role="alert" className="mt-4 border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || post.trim() === ""} className={`${LARGE_SOLID_BUTTON} mt-6`}>
        {copy.paste}
      </button>
    </form>
  );
}
