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
  titleLead: "Paste a post. We'll mark the generic phrases",
  titleRed: "in red.",
  subtitle:
    "Then we ask what really happened and rewrite it with only your facts. No invented numbers, no fake stories. Free, no signup.",
  inputLabel: "Post to roast",
  placeholder: "Paste a LinkedIn or X post here…",
  // True on Gemini's unpaid and paid API tiers (https://ai.google.dev/gemini-api/terms) and under Groq's terms
  // (https://console.groq.com/docs/your-data). Re-check both before shortening.
  privacyNote:
    "We don't store your post. Google's Gemini reads it, and Google may keep it and use it to improve its products. If Gemini is busy, Groq may do your rewrite instead. Leave out anything confidential.",
  privacyLink: "How we handle your text",
  examplesLabel: "Try a made-up one:",
  submit: "Roast it",
  again: "Roast another post",
  translationLabel: "What it actually says:",
  noMarks: "Nothing to strike. The score comes from the shape of the post, not single phrases.",
  quickCheck: "Quick check only: this is what the word checks found.",
  quickCheckBusy: "Quick check only. The editor is busy.",
  retry: "Try again",
} as const;
