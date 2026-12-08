/** UI copy for the Red Pen flow (roast → fix → rewrite → post). Data only. Spec: docs/mvp/03_FIX_IT_SPEC.md. */

export const FIX_LOADING_LINES: readonly string[] = [
  "Circling the vague bits…",
  "Thinking of what a ghostwriter would ask…",
  "Looking for the story under the buzzwords…",
];

export const REWRITE_LOADING_LINES: readonly string[] = [
  "Putting your details where the fluff was…",
  "Crossing out the stock phrases…",
  "Checking we didn't invent anything…",
  "Reading it out loud once…",
];

export const REDPEN_COPY = {
  liveScore: (score: number, marked: number) => `Slop score ${score}/100 · ${marked} marked`,
  fixTitleAtZero: "No buzzwords or common sayings found. Your own details can still make it stronger.",
  fixTitle: "The fix is in what only you know.",
  fixBody: "Answer two or three quick questions. We rewrite the post with your real details and nothing made up.",
  fixButton: "Fix it",
  shareLabel: "Or just share the score:",
  askingTitle: "A few questions, one line each",
  askingBody: "Skip any you can't answer. Numbers, names and what actually happened work best.",
  answerPlaceholder: "One line is enough",
  answerLabel: "Your answer",
  needOneAnswer: "Answer at least one question, even in a few words.",
  rewriteButton: "Rewrite",
  fallbackNote: "The AI editor is resting, so these are standard questions. They still work.",
  resultTitle: "Your post, with the slop taken out",
  voicedNote: (baseline: number | null) =>
    baseline === null ? "Written in your voice." : `Written in your voice. Your own posts score ${baseline}.`,
  beforeLabel: "Before",
  afterLabel: "After",
  scoreLabel: "Slop score",
  editHint: "It's yours now. Edit anything before you post.",
  checkTitle: "check these",
  checkBody: "We couldn't find these numbers or names in your post, answers or saved facts. Fix or remove them before posting.",
  postButton: "Post it",
  postNote: "Opens LinkedIn with the text filled in. We copy it too, in case LinkedIn drops it.",
  copyButton: "Copy text",
  copied: "Copied",
  remaining: (count: number, paid: boolean) =>
    `${count} ${count === 1 ? "fix" : "fixes"} left ${paid ? "on your code" : "free today"}.`,
  betaLabel: "Beta",
  feedbackLead: "Something off, or missing?",
  feedbackLink: "Tell us in one line",
  feedbackSubject: "Plainspoke beta feedback",
  again: "Fix another post",
  paywallTitle: "Keep fixing with Pro.",
  paywallBody: "200 fixes a month, plus every post rewritten for X and Threads. Paid by UPI, never renews by itself.",
  paywallLink: "See Pro",
  versionsTitle: "The same post, for X and Threads",
  channelName: { x: "X", threads: "Threads" },
  threadOf: (count: number) => `Thread of ${count}`,
  copyPart: (channel: string, index: number) => `Copy ${channel} post ${index}`,
  openIn: (channel: string) => `Open ${channel}`,
  lockedButton: (channel: string) => `Write it for ${channel} (Pro)`,
  truncatedNote: "Too long for this channel, so the end was cut. Edit before posting.",
  lockedPaywall: {
    paywallTitle: "X and Threads versions are part of Pro.",
    paywallBody:
      "Pro writes every fix for X and Threads too, each within the limit, 200 fixes a month. Paid by UPI, never renews by itself.",
  },
  savedCodeNotice: {
    expired: "Your Pro period has ended, so you're back on Free. Pay again to get Pro back.",
    unknown: "Your saved Pro code isn't working, so you're on Free for now. Check the code in the email we sent you.",
    used_up:
      "You've used every fix on your Pro code, so you're on the free daily fixes for now. Need more? Pay for another period and we'll email you a new code.",
  },
  codeLabel: "Have an access code?",
  codeSummary: "Already paid? Enter your Pro code",
  codeButton: "Use code",
  codeBusy: "Working on it. This can take a few seconds.",
} as const;
