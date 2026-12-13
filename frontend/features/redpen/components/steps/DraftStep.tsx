"use client";

import type { FormEvent, RefObject } from "react";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { STEP_COPY } from "@/features/redpen/copy";
import { LARGE_SOLID_BUTTON } from "@/features/redpen/styles";
import { canSubmitPost, LivePenInput } from "@/features/redpen/components/LivePenInput";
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

/** Paste the draft; the red pen marks it as it goes in. "Roast it" sends it to be scored. */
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
      <button
        type="submit"
        disabled={busy || post.trim() === "" || !canSubmitPost(post)}
        className={`${LARGE_SOLID_BUTTON} mt-6`}
      >
        {busy ? copy.pasting : copy.paste}
      </button>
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
