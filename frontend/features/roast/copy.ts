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
  eyebrow: "The Slop Score",
  title: "Is your post human, or just LinkedIn wallpaper?",
  subtitle: "Paste any post: yours, your boss's, the one everyone keeps resharing. Free, no signup, nothing saved.",
  placeholder: "Paste a LinkedIn or X post here…",
  examplesLabel: "Or try a cursed example:",
  submit: "Roast it",
  again: "Roast another",
  translationLabel: "What it actually says:",
  fallbackNote: "The AI judge is resting, so this one is a quick automatic verdict. The score is still the real score.",
  ctaTitle: "Now write mine without the slop",
  ctaBody: "Paste a few of your own posts and what you shipped. You get three posts in your voice, free.",
  ctaMine: "This is my post. Use it to learn how I write.",
  ctaButton: "Write my posts",
} as const;
