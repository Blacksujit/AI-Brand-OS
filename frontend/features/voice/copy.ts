/** UI copy for the voice profile sheet. Data only. Spec: docs/mvp/05_V2_SPEC.md §6.1. */
import { VOICE_LIMITS, type VoicePostsProblem } from "@/lib/voice/fingerprint";

/** Why a save didn't fully work: the posts' own problem, or the browser refusing to store them. */
export type VoiceSaveProblem = VoicePostsProblem | "notStored";

export const VOICE_COPY = {
  title: "Make it sound like you",
  body: `Paste a few posts you wrote yourself. We learn how you write (sentence length, openers, the words you lean on) and rewrite in that voice. We save them only in this browser. Up to ${VOICE_LIMITS.promptExemplars} go to Google's Gemini with each rewrite, or to Groq if Gemini is busy.`,
  postLabel: (index: number) => `Your post ${index + 1}`,
  placeholder: "Paste a post you wrote, as you posted it",
  addPost: "Add another post",
  save: "Save my voice",
  edit: "Edit posts",
  remove: "Remove",
  cancel: "Cancel",
  rewriteInVoice: "Rewrite again in my voice",
  savedTitle: "Your voice is saved",
  summary: (posts: number, avgWords: number) =>
    `${posts} ${posts === 1 ? "post" : "posts"} · about ${avgWords} words a sentence`,
  signatureLabel: "Words you lean on:",
  proNote: `Up to ${VOICE_LIMITS.proPosts} posts with an access code.`,
  problems: {
    tooFew: `Paste at least ${VOICE_LIMITS.minPosts} posts.`,
    tooMany: (max: number) => `Keep it to ${max} posts.`,
    tooShort: `Each post needs at least ${VOICE_LIMITS.postMin} characters.`,
    tooLong: `Each post can be at most ${VOICE_LIMITS.postMax} characters.`,
    notStored: "Saved for this visit only: this browser won't let us store it.",
  },
} as const;

export function voiceProblemMessage(problem: VoiceSaveProblem, maxPosts: number): string {
  return problem === "tooMany" ? VOICE_COPY.problems.tooMany(maxPosts) : VOICE_COPY.problems[problem];
}
