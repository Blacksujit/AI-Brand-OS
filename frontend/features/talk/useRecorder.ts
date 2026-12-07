"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { transcribe } from "@/features/talk/api";
import { browserMicrophone } from "@/features/talk/microphone";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { TalkRecorder, type Clock, type RecorderState } from "@/lib/talk/recorder";

const NOTICE_STORAGE_KEY = "plainspoke-talk-notice";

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
  /** Whether the notice about where the audio goes was accepted in this browser. Read when asked, not on load. */
  noticeAccepted(): boolean;
  acceptNotice(): void;
  start(): void;
  stop(): void;
  resend(): void;
  cancel(): void;
}

/** Connects TalkRecorder to the browser. The microphone is released when the component goes away. */
export function useRecorder(maxSeconds: number, onText: (text: string) => void): RecorderControls {
  const recorderRef = useRef<TalkRecorder | null>(null);
  const noticeRef = useRef<JsonStore<true> | null>(null);
  const acceptedRef = useRef(false);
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
    noticeRef.current = new LocalJsonStore(window.localStorage, NOTICE_STORAGE_KEY, (raw) => (raw === true ? true : null));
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

  const noticeAccepted = useCallback(() => acceptedRef.current || noticeRef.current?.load() === true, []);
  const acceptNotice = useCallback(() => {
    // Also kept here: a browser that refuses storage still counts as accepted for this visit.
    acceptedRef.current = true;
    noticeRef.current?.save(true);
  }, []);
  const start = useCallback(() => void recorderRef.current?.start(), []);
  const stop = useCallback(() => void recorderRef.current?.stop(), []);
  const resend = useCallback(() => void recorderRef.current?.resend(), []);
  const cancel = useCallback(() => recorderRef.current?.cancel(), []);

  return { supported, state, noticeAccepted, acceptNotice, start, stop, resend, cancel };
}
