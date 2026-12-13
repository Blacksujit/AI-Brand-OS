"use client";

import { useDeferredValue, useLayoutEffect, useMemo, type RefObject } from "react";
import { slopReport } from "@/lib/roast/score";
import { markablePhrases, markupSegments, withoutHashtags } from "@/lib/roast/markup";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { classifyPost } from "@/lib/gate/classify";
import { DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS } from "@/lib/gate/defaults";
import { GATE_COPY } from "@/lib/gate/copy";

interface LivePenInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  maxLength: number;
  placeholder: string;
  label: string;
  minRows?: number;
  /** The waitlist quick check: no hashtag marks and no score line (the page words its own summary). */
  quick?: boolean;
}

const MIN_ROWS = 7;
/** Shared by the mirror and the textarea: any difference here misaligns the marks. */
const TEXT_BOX = "px-5 py-4 text-[17px] whitespace-pre-wrap break-words";

/** Refused input cannot be roasted; non-English posts can still move on to questions and a rewrite. */
export function canSubmitPost(value: string): boolean {
  return classifyPost(value.trim(), DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS).kind !== "refused";
}

/**
 * The post textarea with the red pen marking slop while you type.
 * Scoring runs in the browser on a deferred copy of the text: no network call per keystroke.
 * A transparent mirror behind the textarea carries the highlights; the textarea grows
 * instead of scrolling, so the two never need scroll syncing.
 */
export function LivePenInput({ id, value, onChange, inputRef, maxLength, placeholder, label, minRows = MIN_ROWS, quick = false }: LivePenInputProps) {
  const deferred = useDeferredValue(value);
  // Score the trimmed text, as /api/roast does, so the live score matches the roast.
  const report = useMemo(() => slopReport(deferred.trim()), [deferred]);
  const phrases = useMemo(() => {
    const found = markablePhrases(report.signals);
    return quick ? withoutHashtags(found) : found;
  }, [report, quick]);
  // Same gate as /api/roast: no live score for a paste the roast would refuse or not score.
  const verdict = useMemo(() => classifyPost(deferred.trim(), DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS), [deferred]);
  const scorable = verdict.kind === "post";
  let feedback = "";
  if (verdict.kind === "refused") feedback = GATE_COPY[verdict.reason];
  else if (verdict.kind === "not-english") feedback = GATE_COPY["not-english"];
  // Mark the current text, not the deferred one, so the mirror always matches the textarea.
  const segments = useMemo(() => markupSegments(value, phrases), [value, phrases]);
  const markedCount = segments.filter((segment) => segment.marked).length;

  useLayoutEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    const grow = (): void => {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    };
    grow();
    window.addEventListener("resize", grow);
    return () => window.removeEventListener("resize", grow);
  }, [value, inputRef]);

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="ruled-sheet relative border border-foreground shadow-[6px_6px_0_var(--ink)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 select-none overflow-hidden text-transparent ${TEXT_BOX}`}
        >
          {segments.map((segment, index) =>
            segment.marked ? (
              <mark key={index} className="live-mark">
                {segment.text}
              </mark>
            ) : (
              <span key={index}>{segment.text}</span>
            ),
          )}
        </div>
        <textarea
          id={id}
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          rows={minRows}
          placeholder={placeholder}
          className={`relative block w-full resize-none overflow-hidden bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none ${TEXT_BOX}`}
        />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4 text-xs tabular-nums text-muted-foreground">
        <span aria-live="polite">
          {!quick && value.trim() ? (scorable ? REDPEN_COPY.liveScore(report.score, markedCount) : feedback) : ""}
        </span>
        <span>
          {value.length}/{maxLength}
        </span>
      </div>
    </div>
  );
}
