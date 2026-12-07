function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** UI copy for talking instead of typing. Data only. The notice must match /legal/privacy (spec 006 Constraints). */
export const TALK_COPY = {
  noticeTitle: "Before you record",
  // True on Gemini's unpaid and paid API tiers, like ROASTER_COPY.privacyNote.
  notice:
    "Your recording goes to Google's Gemini, which turns it into text. We don't keep it. Google may keep it and use it to improve its products, and people at Google may listen to it. Leave out anything confidential, like a client's name.",
  language: "Speak English, Hindi or Hinglish. You get English text to correct before anything is written.",
  noticeLink: "How we handle recordings",
  accept: "Start recording",
  decline: "Not now",
  asking: "Allow the microphone…",
  stop: "Done talking",
  discard: "Discard",
  sending: "Writing down what you said…",
  resend: "Try again",
  timeLeft: (seconds: number) => `Recording. ${clock(seconds)} left`,
  /** Read out by screen readers; the visible time changes every second and is not. */
  announceRecording: "Recording.",
  announceEnding: "Ten seconds left.",
} as const;
