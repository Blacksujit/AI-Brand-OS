// Run: node --import ./test/alias.mjs --test lib/talk/recorder.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { TALK_MESSAGES } from "./copy.ts";
import { pickRecorderType, TalkRecorder, type RecorderState, type SendResult } from "./recorder.ts";

const AUDIO = new Blob(["sound"], { type: "audio/webm" });
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

interface SetupOptions {
  openError?: string;
  /** Keep the permission prompt open until `allow()`. */
  prompt?: boolean;
  audio?: Blob;
  stopFails?: boolean;
  results?: SendResult[];
  /** Keep every send open until `reply()`. */
  slow?: boolean;
}

/** A recorder with a fake microphone, clock and server. */
function setup({ openError, prompt = false, audio = AUDIO, stopFails = false, results = [{ ok: true, text: "Hello" }], slow = false }: SetupOptions = {}) {
  const log = { states: [] as RecorderState[], texts: [] as string[], sent: [] as Blob[], opened: 0, released: 0, timers: 0 };
  let now = 1_000;
  let tick: (() => void) | null = null;
  let lost = (): void => {};
  let allow = (): void => {};
  let reply = (): void => {};
  const recorder = new TalkRecorder({
    maxSeconds: 120,
    microphone: {
      async open(onLost) {
        log.opened += 1;
        lost = onLost;
        if (prompt) await new Promise<void>((resolve) => (allow = resolve));
        if (openError) throw Object.assign(new Error("no"), { name: openError });
        return {
          stop: async () => {
            if (stopFails) throw new Error("recorder broke");
            return audio;
          },
          release: () => void (log.released += 1),
        };
      },
    },
    clock: {
      now: () => now,
      every: (_ms, run) => {
        tick = run;
        log.timers += 1;
        return () => {
          tick = null;
          log.timers -= 1;
        };
      },
    },
    send: async (blob) => {
      const index = log.sent.push(blob) - 1;
      if (slow) await new Promise<void>((resolve) => (reply = resolve));
      return results[index] ?? { ok: false, message: "unexpected", retry: false };
    },
    onText: (text) => void log.texts.push(text),
    onChange: (state) => void log.states.push(state),
  });
  return {
    recorder,
    log,
    last: () => log.states.at(-1),
    pass: async (seconds: number) => {
      now += seconds * 1000;
      tick?.();
      await flush();
    },
    lose: () => lost(),
    allow: () => allow(),
    reply: async () => {
      reply();
      await flush();
    },
  };
}

test("asking, recording, sending, then the text", async () => {
  const { recorder, log } = setup();
  await recorder.start();
  await recorder.stop();
  assert.deepEqual(log.states, [{ kind: "asking" }, { kind: "recording", secondsLeft: 120 }, { kind: "sending", slow: false }, { kind: "idle" }]);
  assert.deepEqual(log.texts, ["Hello"]);
  assert.deepEqual([log.sent.length, log.released, log.timers], [1, 1, 0]);
});

test("it shows the time left and stops by itself at 2 minutes (AC1)", async () => {
  const { pass, recorder, log, last } = setup();
  await recorder.start();
  await pass(45);
  assert.deepEqual(last(), { kind: "recording", secondsLeft: 75 });
  await pass(74);
  assert.deepEqual(last(), { kind: "recording", secondsLeft: 1 });
  assert.equal(log.sent.length, 0);
  await pass(1);
  assert.deepEqual([log.sent.length, log.texts.length, log.released], [1, 1, 1]);
});

test("a second without a change is not reported twice", async () => {
  const { pass, recorder, log } = setup();
  await recorder.start();
  await pass(1.1);
  const before = log.states.length;
  await pass(0.2);
  assert.equal(log.states.length, before);
});

test("microphone refused, missing or broken: one plain line, nothing to resend (AC5)", async () => {
  const cases = { NotAllowedError: TALK_MESSAGES.micRefused, NotFoundError: TALK_MESSAGES.micMissing, NotReadableError: TALK_MESSAGES.micFailed };
  for (const [openError, message] of Object.entries(cases)) {
    const { recorder, log, last } = setup({ openError });
    await recorder.start();
    assert.deepEqual(last(), { kind: "failed", message, canResend: false });
    assert.equal(log.sent.length, 0);
  }
});

test("a failed send can be sent again with the same audio (ADR-005)", async () => {
  const { recorder, log, last } = setup({ results: [{ ok: false, message: "Busy", retry: true }, { ok: true, text: "Hello" }] });
  await recorder.start();
  await recorder.stop();
  assert.deepEqual(last(), { kind: "failed", message: "Busy", canResend: true });
  await recorder.resend();
  assert.deepEqual(log.texts, ["Hello"]);
  assert.equal(log.sent[0], log.sent[1]);
  assert.equal(log.opened, 1);
});

test("a long wait is reported once, after 8 seconds, and again on a resend", async () => {
  const busy: SendResult = { ok: false, message: "Busy", retry: true };
  const { pass, reply, recorder, log, last } = setup({ slow: true, results: [busy, { ok: true, text: "Hello" }] });
  await recorder.start();
  await pass(60);
  void recorder.stop();
  await flush();
  await pass(7.9);
  assert.deepEqual(last(), { kind: "sending", slow: false }, "recording time doesn't count as waiting");
  await pass(0.1);
  assert.deepEqual(last(), { kind: "sending", slow: true });
  const changes = log.states.length;
  await pass(5);
  assert.equal(log.states.length, changes);
  await reply();
  assert.deepEqual([last()?.kind, log.timers], ["failed", 0]);

  void recorder.resend();
  await pass(1);
  assert.deepEqual(last(), { kind: "sending", slow: false });
  await pass(7);
  assert.deepEqual(last(), { kind: "sending", slow: true });
  await reply();
  assert.deepEqual([log.texts, log.timers], [["Hello"], 0]);
});

test("leaving during a long wait stops the clock", async () => {
  const { recorder, log, last } = setup({ slow: true });
  await recorder.start();
  void recorder.stop();
  await flush();
  recorder.cancel();
  assert.deepEqual([last()?.kind, log.timers], ["idle", 0]);
});

test("silence can't be sent again, and delivered audio is forgotten", async () => {
  const silent = setup({ results: [{ ok: false, message: "Nothing heard", retry: false }] });
  await silent.recorder.start();
  await silent.recorder.stop();
  assert.deepEqual(silent.last(), { kind: "failed", message: "Nothing heard", canResend: false });
  await silent.recorder.resend();
  assert.equal(silent.log.sent.length, 1);

  const done = setup();
  await done.recorder.start();
  await done.recorder.stop();
  await done.recorder.resend();
  assert.equal(done.log.sent.length, 1);
});

test("an empty recording is not sent", async () => {
  const { recorder, log, last } = setup({ audio: new Blob([]) });
  await recorder.start();
  await recorder.stop();
  assert.deepEqual(last(), { kind: "failed", message: TALK_MESSAGES.notHeard, canResend: false });
  assert.equal(log.sent.length, 0);
});

test("the microphone is released when the recorder breaks", async () => {
  const { recorder, log, last } = setup({ stopFails: true });
  await recorder.start();
  await recorder.stop();
  assert.deepEqual(last(), { kind: "failed", message: TALK_MESSAGES.micFailed, canResend: false });
  assert.deepEqual([log.released, log.timers], [1, 0]);
});

test("losing the microphone mid-way keeps what was said, once", async () => {
  const { recorder, log, lose } = setup();
  await recorder.start();
  lose();
  lose();
  await flush();
  assert.deepEqual([log.sent.length, log.texts.length, log.released], [1, 1, 1]);
});

test("cancel while recording drops the audio and releases the microphone", async () => {
  const { recorder, log, last } = setup();
  await recorder.start();
  recorder.cancel();
  await recorder.stop();
  assert.deepEqual(last(), { kind: "idle" });
  assert.deepEqual([log.sent.length, log.released, log.timers], [0, 1, 0]);
});

test("leaving during the permission prompt releases a microphone allowed later", async () => {
  const { recorder, log, last, allow } = setup({ prompt: true });
  const started = recorder.start();
  recorder.cancel();
  allow();
  await started;
  assert.deepEqual(last(), { kind: "idle" });
  assert.deepEqual([log.released, log.timers], [1, 0]);
});

test("leaving while sending ignores the text that comes back", async () => {
  const { recorder, log, last } = setup();
  await recorder.start();
  const stopped = recorder.stop();
  recorder.cancel();
  await stopped;
  assert.deepEqual(log.texts, []);
  assert.deepEqual(last(), { kind: "idle" });
});

test("pressing start twice opens one microphone", async () => {
  const { recorder, log } = setup();
  await Promise.all([recorder.start(), recorder.start()]);
  assert.equal(log.opened, 1);
});

test("WebM first, then MP4, else no recording", () => {
  assert.equal(pickRecorderType(() => true), "audio/webm;codecs=opus");
  assert.equal(pickRecorderType((type) => type === "audio/mp4"), "audio/mp4");
  assert.equal(pickRecorderType(() => false), null);
});
