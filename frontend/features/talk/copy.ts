function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** UI copy for talking instead of typing. Data only. The notice must match /legal/privacy (spec 006 Constraints). */
export const TALK_COPY = {
  button: "Talk instead",
  /** Replaces the text in the box. */
  buttonAgain: "Record it again",
  /** Above the box once it holds a transcript: a Hindi speaker is checking a translation (ADR-002). */
  transcriptLabel: "What we heard, in English. Correct anything that's wrong, names and numbers first.",
  writeButton: "Write my post",
  questionsTitle: "Answer any of these, or none",
  questionsBody: "Details only you know make the post better. Numbers, names and what actually happened work best.",
  questionsPending: "Check the text above. We're thinking of a few questions, but you don't have to wait for them.",
  questionsMissing: "We have no questions this time. You can still have your post written.",
  /** Read out by screen readers when the questions appear. */
  questionsReady: "There are questions below the text. Answering is optional.",
  answerButton: "Answer by talking",
  answerHeard: "Check what we heard, names and numbers first.",
  answerTooLong: (length: number, max: number) => `${length} of ${max} characters. Shorten this answer to go on.`,
  answersTooLong: "One of your answers is too long. Shorten it, then try again.",
  startAgain: "Start again",
  result: {
    resultTitle: "What you said, as a post",
    resultNote: "We check numbers and names, not every word. Read it once before you post.",
    checkBody: "We couldn't find these numbers or names in what you said, your answers or saved facts. Fix or remove them before posting.",
  },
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
  sendingSlow: "Taking longer than usual. Your recording is safe in this tab.",
  resend: "Try again",
  timeLeft: (seconds: number) => `Recording. ${clock(seconds)} left`,
  /** Read out by screen readers; the visible time changes every second and is not. */
  announceRecording: "Recording.",
  announceEnding: "Ten seconds left.",
} as const;
