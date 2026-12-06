/** What the user reads when a paste isn't scored. Data only; one line each: what was wrong, what to paste instead. */
import type { RefusalReason } from "@/lib/gate/classify";

export const GATE_COPY: Record<RefusalReason | "not-english", string> = {
  gibberish: "This doesn't read as words, so there's nothing to score. Paste the text of a post.",
  repetition: "This is the same thing over and over, so there's nothing to score. Paste the text of a post.",
  "no-words": "There are no words here to read, only emoji or symbols. Paste the text of a post.",
  "bare-link": "We can't open links. Paste the post's text, not the link to it.",
  code: "This looks like code, not a post. Paste the text of a post.",
  abuse: "We don't score or rewrite posts that attack people. Paste the post you want to fix.",
  "not-english":
    "The score reads English only, so we can't score this one. You can still get questions and a rewrite.",
};
