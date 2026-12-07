/** UI copy for the Monday brief. Data only. Nothing here may suggest a schedule or a reminder (spec 004 FR-008). */
export const BRIEF_LOADING_LINES: readonly string[] = [
  "Finding the story in your answers…",
  "Putting it in an order a stranger can follow…",
  "Checking we didn't invent anything…",
];

export const BRIEF_COPY = {
  label: "Monday brief",
  proLabel: "Part of Pro",
  proLink: "See Pro",
  title: "Three questions.",
  titleRed: "One post.",
  body: "No draft needed. Tell us about your week in a line or two each, and we shape your answers into one post. We flag numbers and names we can't find in what you told us.",
  anyDay: "Make it your Monday habit, or come back any day. We don't send reminders or post for you.",
  placeholder: "Write it like you'd say it",
  // Same facts as ROASTER_COPY.privacyNote: true on Gemini's unpaid and paid API tiers.
  privacyNote:
    "We don't store your answers. This tab keeps them until your post is written or you close it. Google's Gemini reads them, along with any saved facts and example posts we send, and Google may keep them and use them to improve its products. Leave out anything confidential, like a client's name.",
  privacyLink: "How we handle your text",
  button: "Write my post",
  cost: "Uses one of your Pro fixes.",
  moreWords: (missing: number) => `About ${missing} more ${missing === 1 ? "word" : "words"} and there's enough to write from. You can skip a question.`,
  voiceReady: "We'll write it in your saved voice.",
  noVoice: "You haven't saved your voice here yet, so we'll write it plainly. You can add it below first.",
  again: "Start another brief",
  result: {
    resultTitle: "Your week, as one post",
    resultNote: "We check numbers and names, not every word. Read it once before you post.",
    checkBody: "We couldn't find these numbers or names in your answers or saved facts. Fix or remove them before posting.",
  },
  paywall: {
    paywallTitle: "The Monday brief is part of Pro.",
    paywallBody: "Your answers stay here while you enter your code. Pro also gives you 200 fixes a month. Paid by UPI, never renews by itself.",
  },
} as const;
