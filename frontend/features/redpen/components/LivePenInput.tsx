"use client";

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, type ReactNode, type RefObject } from "react";
import { slopReport } from "@/lib/roast/score";
import { markablePhrases, markupSegments } from "@/lib/roast/markup";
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
  /** `inset`: ruled lines on a sheet the page draws. `sheet`: the /home first visit (spec 038): a visible label, no shadow, no score, and a count only near the limit. */
  look?: "card" | "sheet" | "inset";
  /** The id of the text that says what is wrong with this draft, when something is. */
  problemId?: string;
  /** The sheet itself, for something drawn over it, and what is drawn there. */
  sheetRef?: RefObject<HTMLDivElement | null>;
  overlay?: ReactNode;
  /** The marks for `text` are on the sheet. They come a moment after the text itself. Must be stable. */
  onMarked?: (text: string, marks: number) => void;
}

const MIN_ROWS = 7;
/** Shared by the mirror and the textarea: any difference here misaligns the marks. */
const TEXT_BOX = {
  card: "px-5 py-4 text-[17px] whitespace-pre-wrap break-words",
  sheet: "px-5 py-4 text-[18px] whitespace-pre-wrap break-words sm:px-7",
  inset: "text-[18px] whitespace-pre-wrap break-words",
};
const SHEET_EDGE = {
  card: "border border-foreground shadow-[6px_6px_0_var(--ink)]",
  sheet: "border border-foreground",
  inset: "ruled-inset",
};
/** How full the box is before the sheet look starts counting. */
const NEAR_LIMIT = 0.9;

/**
 * The post textarea with the red pen marking slop while you type.
 * Scoring runs in the browser on a deferred copy of the text: no network call per keystroke.
 * A transparent mirror behind the textarea carries the highlights; the textarea grows
 * instead of scrolling, so the two never need scroll syncing.
 */
export function LivePenInput({ id, value, onChange, inputRef, maxLength, placeholder, label, minRows = MIN_ROWS, look = "card", problemId, sheetRef, overlay, onMarked }: LivePenInputProps) {
  const deferred = useDeferredValue(value);
  // Score the trimmed text, as /api/roast does, so the live score matches the roast.
  const report = useMemo(() => slopReport(deferred.trim()), [deferred]);
  const phrases = useMemo(() => markablePhrases(report.signals), [report]);
  // Same gate as /api/roast: no live score for a paste the roast would refuse or not score.
  const verdict = useMemo(() => classifyPost(deferred.trim(), DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS), [deferred]);
  const scorable = verdict.kind === "post";
  // A refusal is said in full by the screen (useDraftProblem), so it isn't repeated here.
  const feedback = verdict.kind === "not-english" ? GATE_COPY["not-english"] : "";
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

  const settled = deferred === value;
  useEffect(() => {
    if (settled) onMarked?.(value, markedCount);
  }, [settled, value, markedCount, onMarked]);

  return (
    <div>
      <label htmlFor={id} className={look !== "card" ? "mb-2 block font-bold text-foreground" : "sr-only"}>
        {label}
      </label>
      <div ref={sheetRef} className={`ruled-sheet relative ${SHEET_EDGE[look]} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground`}>
        <div
          aria-hidden="true"
          data-draft-mirror=""
          className={`pointer-events-none absolute inset-0 select-none overflow-hidden text-transparent ${TEXT_BOX[look]}`}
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
          className={`relative block w-full resize-none overflow-hidden bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none ${TEXT_BOX[look]}`}
          aria-invalid={problemId ? true : undefined}
          aria-describedby={problemId}
        />
        {overlay}
      </div>
      {look !== "card" ? (
        <p aria-live="polite" className="mt-2 text-sm tabular-nums text-muted-foreground empty:hidden">
          {value.length >= maxLength * NEAR_LIMIT ? REDPEN_COPY.nearLimit(value.length, maxLength) : null}
        </p>
      ) : (
        <div className="mt-2 flex items-baseline justify-between gap-4 text-sm tabular-nums text-muted-foreground">
          <span aria-live="polite">
            {value.trim() ? (scorable ? REDPEN_COPY.liveScore(report.score, markedCount) : feedback) : ""}
          </span>
          <span>
            {value.length}/{maxLength}
          </span>
        </div>
      )}
    </div>
  );
}
