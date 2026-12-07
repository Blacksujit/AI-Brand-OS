/**
 * Records one voice note and hands it over for transcription (spec 006 ADR-006). Pure: the microphone, clock and
 * sender are passed in, so node:test runs it with fakes. The audio lives in memory only, until it becomes text.
 */
import { TALK_MESSAGES } from "@/lib/talk/copy";

export type RecorderState =
  | { kind: "idle" }
  /** The browser is asking for the microphone. */
  | { kind: "asking" }
  | { kind: "recording"; secondsLeft: number }
  /** `slow`: it is taking longer than usual. */
  | { kind: "sending"; slow: boolean }
  /** `canResend`: the recording is still here, so nobody has to say it again (ADR-005). */
  | { kind: "failed"; message: string; canResend: boolean };

export interface RecordingSession {
  /** Ends the recording and returns all of it. Also works when the recording has already ended by itself. */
  stop(): Promise<Blob>;
  /** Turns the microphone off. */
  release(): void;
}

export interface Microphone {
  /** Asks for the microphone and starts recording. `onLost` runs if the recording ends without `stop`. */
  open(onLost: () => void): Promise<RecordingSession>;
}

export interface Clock {
  now(): number;
  /** Runs `run` repeatedly until the returned function is called. */
  every(ms: number, run: () => void): () => void;
}

/** `retry`: the same recording may work if sent again. */
export type SendResult = { ok: true; text: string } | { ok: false; message: string; retry: boolean };

export interface RecorderDeps {
  maxSeconds: number;
  microphone: Microphone;
  clock: Clock;
  /** Must not throw: failures are results. */
  send: (audio: Blob) => Promise<SendResult>;
  onText: (text: string) => void;
  onChange: (state: RecorderState) => void;
}

const TICK_MS = 250;
const SLOW_AFTER_MS = 8_000;
const RECORDER_TYPES = ["audio/webm;codecs=opus", "audio/mp4"] as const;

/** The first type this browser can record, or null when it can't record anything we accept. */
export function pickRecorderType(isSupported: (type: string) => boolean): (typeof RECORDER_TYPES)[number] | null {
  return RECORDER_TYPES.find(isSupported) ?? null;
}

function microphoneMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return TALK_MESSAGES.micRefused;
  return name === "NotFoundError" ? TALK_MESSAGES.micMissing : TALK_MESSAGES.micFailed;
}

export class TalkRecorder {
  private readonly deps: RecorderDeps;
  private state: RecorderState = { kind: "idle" };
  private session: RecordingSession | null = null;
  private stopTicking: (() => void) | null = null;
  private audio: Blob | null = null;
  /** Goes up on every start and cancel, so work that finishes late knows it is no longer wanted. */
  private run = 0;

  constructor(deps: RecorderDeps) {
    this.deps = deps;
  }

  async start(): Promise<void> {
    if (this.state.kind !== "idle" && this.state.kind !== "failed") return;
    const run = ++this.run;
    this.audio = null;
    this.change({ kind: "asking" });
    let session: RecordingSession;
    try {
      session = await this.deps.microphone.open(() => {
        if (run === this.run) void this.stop();
      });
    } catch (error: unknown) {
      if (run === this.run) this.fail(microphoneMessage(error));
      return;
    }
    if (run !== this.run) {
      session.release();
      return;
    }
    this.session = session;
    const startedAt = this.deps.clock.now();
    this.change({ kind: "recording", secondsLeft: this.deps.maxSeconds });
    this.stopTicking = this.deps.clock.every(TICK_MS, () => this.tick(startedAt));
  }

  /** Ends the recording and sends it. */
  async stop(): Promise<void> {
    const { session, run } = this;
    if (this.state.kind !== "recording" || !session) return;
    this.session = null;
    this.startSending();
    let audio: Blob;
    try {
      audio = await session.stop();
    } catch {
      if (run === this.run) this.fail(TALK_MESSAGES.micFailed);
      return;
    } finally {
      session.release();
    }
    if (run !== this.run) return;
    if (audio.size === 0) {
      this.fail(TALK_MESSAGES.notHeard);
      return;
    }
    await this.deliver(audio);
  }

  /** Sends the recording that failed once more. */
  async resend(): Promise<void> {
    if (this.state.kind !== "failed" || !this.audio) return;
    this.startSending();
    await this.deliver(this.audio);
  }

  /** Drops everything and turns the microphone off. Also for leaving the page. */
  cancel(): void {
    this.run += 1;
    this.endTicking();
    this.session?.release();
    this.session = null;
    this.audio = null;
    this.change({ kind: "idle" });
  }

  private async deliver(audio: Blob): Promise<void> {
    const { run } = this;
    const result = await this.deps.send(audio);
    if (run !== this.run) return;
    if (!result.ok) {
      this.audio = result.retry ? audio : null;
      this.fail(result.message);
      return;
    }
    this.audio = null;
    this.endTicking();
    this.change({ kind: "idle" });
    this.deps.onText(result.text);
  }

  private startSending(): void {
    this.endTicking();
    this.change({ kind: "sending", slow: false });
    const sentAt = this.deps.clock.now();
    this.stopTicking = this.deps.clock.every(TICK_MS, () => {
      if (this.deps.clock.now() - sentAt < SLOW_AFTER_MS) return;
      this.endTicking();
      this.change({ kind: "sending", slow: true });
    });
  }

  private tick(startedAt: number): void {
    if (this.state.kind !== "recording") return;
    const elapsed = (this.deps.clock.now() - startedAt) / 1000;
    const secondsLeft = Math.ceil(this.deps.maxSeconds - elapsed);
    if (secondsLeft <= 0) void this.stop();
    else if (secondsLeft !== this.state.secondsLeft) this.change({ kind: "recording", secondsLeft });
  }

  private endTicking(): void {
    this.stopTicking?.();
    this.stopTicking = null;
  }

  private fail(message: string): void {
    this.endTicking();
    this.change({ kind: "failed", message, canResend: this.audio !== null });
  }

  private change(state: RecorderState): void {
    this.state = state;
    this.deps.onChange(state);
  }
}
