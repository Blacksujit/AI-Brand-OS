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
  subtitle: "Yours, your boss's, the one everyone keeps resharing. Free, no signup, nothing saved.",
  inputLabel: "Post to roast",
  placeholder: "Paste a LinkedIn or X post here…",
  examplesLabel: "Try a made-up one:",
  submit: "Roast it",
  again: "Roast another post",
  translationLabel: "What it actually says:",
  noMarks: "Nothing to strike. The score comes from the shape of the post, not single phrases.",
  fallbackNote: "The AI judge is resting, so this one is a quick automatic verdict. The score is still the real score.",
  ctaTitle: "Now write mine without the slop",
  ctaBody: "Paste a few of your own posts and what you shipped. You get three posts in your voice, free.",
  ctaMine: "This is my post. Use it to learn how I write.",
  ctaButton: "Write my posts",
} as const;
