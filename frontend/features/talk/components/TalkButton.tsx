"use client";

import { useEffect, useRef } from "react";
import { Mic, Square } from "lucide-react";
import { OUTLINE_BUTTON, TEXT_BUTTON } from "@/features/redpen/styles";
import { TALK_COPY } from "@/features/talk/copy";
import { useRecorder } from "@/features/talk/useRecorder";
import type { RecorderState } from "@/lib/talk/recorder";

interface TalkButtonProps {
  /** What the button says when nothing is being recorded. */
  label: string;
  maxSeconds: number;
  onText: (text: string) => void;
  disabled?: boolean;
  /** The id of the text that explains this button: its question, or the privacy note. */
  describedBy?: string;
  /** Shown beside the button until it is pressed. */
  hint?: string;
  /**
   * Told when recording or sending starts and ends, so the page can hold back other requests meanwhile. Also told
   * when the button goes away while talking. Must be stable (useCallback).
   */
  onBusyChange?: (busy: boolean) => void;
}

const ENDING_SECONDS = 10;

function announcement(state: RecorderState): string {
  if (state.kind === "recording") {
    return state.secondsLeft <= ENDING_SECONDS ? TALK_COPY.announceEnding : TALK_COPY.announceRecording;
  }
  if (state.kind !== "sending") return "";
  return state.slow ? TALK_COPY.sendingSlow : TALK_COPY.sending;
}

/**
 * Records a voice note and returns it as text. One main button starts and stops, so keyboard focus never moves
 * while talking. Shows nothing in a browser that can't record. Show who gets the recording before it: pressing records at once.
 */
export function TalkButton({ label, maxSeconds, onText, disabled = false, describedBy, hint, onBusyChange }: TalkButtonProps) {
  const { supported, state, start, stop, resend, cancel } = useRecorder(maxSeconds, onText);
  const mainRef = useRef<HTMLButtonElement | null>(null);

  const recording = state.kind === "recording";
  const waiting = state.kind === "asking" || state.kind === "sending";
  const talking = recording || waiting;

  useEffect(() => {
    if (!talking) return;
    onBusyChange?.(true);
    return () => onBusyChange?.(false);
  }, [talking, onBusyChange]);

  if (!supported) return null;

  const pressMain = (): void => {
    if (waiting) return;
    if (recording) stop();
    else start();
  };
  // These buttons disappear when pressed, so focus goes back to the main one.
  const thenFocusMain = (action: () => void) => (): void => {
    action();
    mainRef.current?.focus();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          ref={mainRef}
          type="button"
          onClick={pressMain}
          disabled={disabled && !talking}
          // Not `disabled` while waiting: that would drop keyboard focus.
          aria-disabled={waiting || undefined}
          aria-describedby={describedBy}
          className={`${OUTLINE_BUTTON} aria-disabled:opacity-60`}
        >
          {recording ? <Square aria-hidden="true" className="h-4 w-4 fill-current" /> : <Mic aria-hidden="true" className="h-4 w-4" />}
          {recording && TALK_COPY.stop}
          {state.kind === "asking" && TALK_COPY.asking}
          {state.kind === "sending" && TALK_COPY.sending}
          {(state.kind === "idle" || state.kind === "failed") && label}
        </button>
        {state.kind === "idle" && hint && <span className="text-sm text-muted-foreground">{hint}</span>}
        {recording && (
          <>
            <span role="timer" className="inline-flex items-center gap-2 font-bold tabular-nums text-foreground">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-foreground motion-safe:animate-pulse" />
              {TALK_COPY.timeLeft(state.secondsLeft)}
            </span>
            <button type="button" onClick={thenFocusMain(cancel)} className={TEXT_BUTTON}>
              {TALK_COPY.discard}
            </button>
          </>
        )}
        {state.kind === "failed" && state.canResend && (
          <button type="button" onClick={thenFocusMain(resend)} disabled={disabled} className={OUTLINE_BUTTON}>
            {TALK_COPY.resend}
          </button>
        )}
      </div>

      {state.kind === "sending" && state.slow && (
        // Read out by the status line below.
        <p aria-hidden="true" className="mt-2 text-foreground">
          {TALK_COPY.sendingSlow}
        </p>
      )}
      {state.kind === "failed" && (
        <p role="alert" className="mt-2 text-foreground">
          {state.message}
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement(state)}
      </p>
    </div>
  );
}
