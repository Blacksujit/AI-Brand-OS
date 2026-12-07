"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { transcribe } from "@/features/talk/api";
import { browserMicrophone } from "@/features/talk/microphone";
import { TalkRecorder, type Clock, type RecorderState } from "@/lib/talk/recorder";

const BROWSER_CLOCK: Clock = {
  now: () => performance.now(),
  every: (ms, run) => {
    const id = window.setInterval(run, ms);
    return () => window.clearInterval(id);
  },
};

export interface RecorderControls {
  /** False while rendering on the server and in browsers that can't record. */
  supported: boolean;
  state: RecorderState;
  start(): void;
  stop(): void;
  resend(): void;
  cancel(): void;
}

/** Connects TalkRecorder to the browser. The microphone is released when the component goes away. */
export function useRecorder(maxSeconds: number, onText: (text: string) => void): RecorderControls {
  const recorderRef = useRef<TalkRecorder | null>(null);
  const onTextRef = useRef(onText);
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<RecorderState>({ kind: "idle" });

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  // Created after mount: window does not exist during server rendering.
  useEffect(() => {
    const microphone = browserMicrophone();
    if (!microphone) return;
    const recorder = new TalkRecorder({
      maxSeconds,
      microphone,
      clock: BROWSER_CLOCK,
      send: transcribe,
      onText: (text) => onTextRef.current(text),
      onChange: setState,
    });
    recorderRef.current = recorder;
    setSupported(true);
    return () => recorder.cancel();
  }, [maxSeconds]);

  const start = useCallback(() => void recorderRef.current?.start(), []);
  const stop = useCallback(() => void recorderRef.current?.stop(), []);
  const resend = useCallback(() => void recorderRef.current?.resend(), []);
  const cancel = useCallback(() => recorderRef.current?.cancel(), []);

  return { supported, state, start, stop, resend, cancel };
}
