/** UI copy for the Slop Roaster. Data only, so it can be edited without touching components. */

/** Shown one after another while the roast is being written. */
export const LOADING_LINES: readonly string[] = [
  "Counting the rocket emojis…",
  "Asking a real human to read it…",
  "Measuring the humblebrag…",
  "Looking for an actual detail…",
  "Removing 'game-changing' from the dictionary…",
  "Checking whether that sunk in…",
];

export const LOADING_LINE_INTERVAL_MS = 1400;

export const ROASTER_COPY = {
  heroStrike: "Thrilled to announce",
  heroStrikeNote: "nobody is thrilled",
  titleLead: "Paste a post. We'll mark the AI slop",
  titleRed: "in red.",
  subtitle:
    "Then we ask what really happened and rewrite it with only your facts. No invented numbers, no fake stories. Free, no signup.",
  inputLabel: "Post to roast",
  placeholder: "Paste a LinkedIn or X post here…",
  // Covers typed text and recordings, and must be on screen before the first recording (spec 006 ADR-008). True on Gemini's
  // unpaid and paid API tiers and under Groq's terms; the details are in /legal/privacy. Re-check both before changing it.
  privacyNote: "AI from Google and Groq handles this. They may keep or review it, so leave out anything confidential.",
  privacyLink: "Privacy",
  examplesLabel: "Try a made-up one:",
  submit: "Roast it",
  again: "Roast another post",
  translationLabel: "What it actually says:",
  noMarks: "Nothing to strike. The score comes from the shape of the post, not single phrases.",
  fallbackNote: "The AI judge is resting, so this one is a quick automatic verdict. The score is still the real score.",
} as const;
