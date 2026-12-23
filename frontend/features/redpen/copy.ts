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
  liveScore: (score: number, marked: number) => `Generic score ${score}/100 · ${marked} marked`,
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
  fallbackNote: "These are our standard questions. Real details in your answers still make the post.",
  resultTitle: "Your post, with your details in",
  voicedNote: (baseline: number | null) =>
    baseline === null ? "Written in your voice." : `Written in your voice. Your own posts score ${baseline}.`,
  beforeLabel: "Before",
  afterLabel: "After",
  scoreLabel: "Specifics check: generic score, lower is better",
  editHint: "It's yours now. Edit anything before you post.",
  checkTitle: "check these",
  checkBody: "We couldn't find these numbers or names in your post, answers or saved facts. Fix or remove them before posting.",
  postButton: "Post it",
  postNote: "Opens LinkedIn with the text filled in. We copy it too, in case LinkedIn drops it.",
  copyButton: "Copy text",
  copied: "Copied",
  /** The free posts are per account, ever (spec 035 D1), so nothing here may hint at more tomorrow. */
  remaining: (count: number, paid: boolean) => {
    if (paid) return `${count} ${count === 1 ? "post" : "posts"} left on your code.`;
    if (count === 0) return "That was your last free post.";
    return count === 1 ? "1 free post left. It doesn't expire." : `${count} free posts left. They don't expire.`;
  },
  betaLabel: "Beta",
  feedbackLead: "Something off, or missing?",
  feedbackLink: "Tell us in one line",
  feedbackSubject: "Plainspoke beta feedback",
  again: "Fix another post",
  /** Under a text box that is nearly or quite full: the browser cuts a longer paste without a word. */
  nearLimit: (used: number, max: number) =>
    used >= max
      ? `That's the limit, ${max.toLocaleString("en-US")} characters. Anything after it was left out.`
      : `${used.toLocaleString("en-US")} of ${max.toLocaleString("en-US")} characters`,
  /** Shared by every paywall (spec 035 S2); the amount comes from features/offer/content.ts. */
  paywallPrice: (amountInr: number) => `Pro is ₹${amountInr} for 30 days, paid once. It never renews by itself.`,
  paywallLink: "Get Pro",
  versionsTitle: "The same post, for X and Threads",
  channelName: { x: "X", threads: "Threads" },
  threadOf: (count: number) => `Thread of ${count}`,
  copyPart: (channel: string, index: number) => `Copy ${channel} post ${index}`,
  openIn: (channel: string) => `Open ${channel}`,
  lockedButton: (channel: string) => `Write it for ${channel} (Pro)`,
  truncatedNote: "Too long for this channel, so the end was cut. Edit before posting.",
  lockedPaywall: {
    paywallTitle: "X and Threads versions are part of Pro.",
    paywallBody: "Pro writes every post for X and Threads too, each within the length limit, and gives you 200 posts a month.",
  },
  savedCodeNotice: {
    expired: "Your Pro period has ended, so you're back on Free. Pay again to get Pro back.",
    unknown: "Your saved Pro code isn't working, so you're on Free for now. Copy it again from Gumroad or the email we sent you.",
    used_up:
      "You've used every post on your Pro code, so you're on Free for now. Need more? Pay for another period to get a new code.",
  },
  codeLabel: "Have an access code?",
  paywallCodeLabel: "Already paid? Paste your license key or Pro code",
  codeSummary: "Already paid? Enter your Pro code",
  codeButton: "Use code",
  codeChecking: "Checking your code…",
  codeBusy: "Working on it. This can take a few seconds.",
} as const;

/** Copy for the one-step-per-screen flow (spec 007). Text comes from the approved canvas. */
export const STEP_COPY = {
  home: {
    title: "Something happened at work. Turn it into a post.",
    sub: "Tell us in your own words. We ask what's missing and write only what's true.",
    haveDraft: "I have a draft",
    privacy: "Leave out anything confidential.",
    privacyLink: "Privacy",
    exampleTitle: "What was said, and what we wrote",
    exampleNote: "A made-up example. Every line comes from something said.",
    asked: "We asked: ",
    pairs: [
      { said: "this furniture store hired me to redesign their checkout", wrote: "A furniture store hired me to redesign their checkout." },
      { said: "on a phone it was taking, like, 9 seconds", wrote: "On a phone, it took 9 seconds to load." },
      {
        asked: "how did you find out nobody used them?",
        said: "I asked who reads the reports. No one could name anyone",
        wrote: "I asked who reads the reports from their tracking scripts. No one could name anyone.",
      },
      { said: "we took those out and now it's about 2 seconds", wrote: "We removed 3 of them. Checkout now loads in about 2 seconds." },
      { said: "we never even touched the design", wrote: "We never touched the design." },
    ],
  },
  draft: {
    title: "Paste your draft",
    sub: "We cross out generic phrases as you paste.",
    placeholder: "Paste a LinkedIn or X post here…",
    label: "Your draft",
    paste: "Mark my draft",
    pasting: "Reading it…",
    pastingSlow: "Taking longer than usual. Your draft is safe.",
  },
  marked: {
    title: "What your draft says",
    actually: "What it actually says:",
    fixIt: "Fix it",
    shareScore: "Share score",
    back: "Edit my draft",
  },
  roasting: {
    title: "Reading your draft",
    note: "Your draft is safe. Nothing is posted anywhere.",
    early: "First marks from the quick check. The full read may add or remove some.",
  },
  /** What each wait is doing, in order. The screen moves down the list on a timer and never ticks a step off. */
  pipeline: {
    roast: ["Reading it", "Marking generic phrases", "Checking each phrase"],
    questions: ["Reading it", "Finding what's missing", "Choosing the shortest questions"],
    rewrite: ["Reading what you told us", "Writing only from your words", "Checking every sentence has a source"],
  },
  asking: {
    looking: "Looking for what's missing",
    lookingNote: "Reading it through. A few short questions are next.",
    writing: "Writing your post",
    writingNote: "Using only what you told us.",
    slow: "Taking longer than usual.",
    slowSafe: "Your answers are safe.",
    yourDraft: "Your draft",
    yourAnswers: "What you told us",
  },
  question: {
    of: (n: number, m: number) => `Question ${n} of ${m}`,
    next: "Next",
    back: "Previous question",
    write: "Write my post",
    skip: "Skip",
    writeNow: "Write it now",
    skipAndWrite: "Skip and write",
    needOne: "Answer at least one, even in a few words.",
    placeholder: "One line is enough",
  },
  post: {
    title: "Your post",
    tapHint: "Tap a sentence to see where it came from. Edit anything.",
    postOn: "Post on LinkedIn",
    copy: "Copy text",
    shareBefore: "Share before and after",
    channels: "Versions for X and Threads (Pro)",
    untracedTitle: (item: string) => `where is ${item} from?`,
    /** The flagged item is a number or a name (lib/fix/grounded.ts); a number always holds a digit. */
    untracedBody: (item: string) =>
      `You didn't tell us this ${/\d/.test(item) ? "number" : "name"}. Correct it, or take it out before you post.`,
    takeOut: "Take it out",
    /** A whole line with no source, not just a number or name in it. */
    openLineTitle: "says who?",
    openLineBody: "We couldn't trace this line to anything you told us. Put it in your own words, or take it out before you post.",
    held: (count: number) => `You can post once every line has a source: ${count} to fix above. Copying always works.`,
    savedTools: "Saved facts and voice",
    briefLink: "Turn your week into posts: Monday brief (Pro)",
    startOver: "Start with another post",
  },
  limit: {
    title: "Those were your free posts.",
    body: "Finish this one with Pro. Your answers stay here.",
    proAdds: (posts: number) => `Pro adds ${posts} for 30 days.`,
    waiting: "Waiting for this post",
    price: (amountInr: number) => `Pro is ₹${amountInr} for 30 days`,
    paidOnce: "Paid once. It never renews by itself.",
    change: "Change my answers",
  },
  /** Marking didn't happen (spec 038, canvas row 18). */
  markFailed: {
    title: "Your draft is safe.",
    body: "We couldn't mark it just now. It's all still here, and this didn't use a free post.",
    tryAgain: "Try again",
    edit: "Edit my draft",
  },
  failed: {
    title: "The post didn't come out right.",
    body: "Your words and answers are still here, and this didn't use a free post.",
    tryAgain: "Try again",
    change: "Change my answers",
  },
  /** Back from Google with the answers kept (spec 038, canvas row 13). */
  back: {
    title: "Your answers are here.",
    sub: "Read them once more, then we write your post from your own words and nothing else.",
    checking: "Checking your sign-in…",
    draftSaid: "Your draft said",
    write: "Write my post",
    change: "Change my answers",
    left: (count: number) => `${count} free ${count === 1 ? "post" : "posts"} left`,
    uses: (remaining: number, limit: number) =>
      `This one uses ${remaining === limit ? "the first" : remaining === 1 ? "the last" : "one"}.`,
  },
  signIn: {
    title: "Sign in to get your post.",
    body: "Your words and answers stay here while you sign in.",
    google: "Continue with Google",
    change: "Change my answers",
  },
} as const;
