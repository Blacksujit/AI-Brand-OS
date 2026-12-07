import type { SpeechText } from "@/lib/llm/groq";

/**
 * Whisper writes words for silence and noise too. Measured 2026-12-08 on quiet and noisy clips and on short real speech:
 * its "no speech" score alone also drops real answers ("510 million"), so an unsure short text is only dropped when it is
 * a known invention or in a language our speakers don't use. When in doubt it is kept: the visitor can correct it.
 */
const UNSURE_NO_SPEECH = 0.1;
/** Whisper's own limit for a failed guess. */
const GUESS_LOGPROB = -1;
const SHORT_WORDS = 5;

const INVENTED: ReadonlySet<string> = new Set([
  "you",
  "the",
  "so",
  "bye",
  "thank you",
  "thanks for watching",
  "thank you for watching",
]);

/** Spoken Hindi is often taken for Urdu. */
const EXPECTED_LANGUAGES: ReadonlySet<string> = new Set(["english", "hindi", "urdu"]);

/** False when the recording held no words and the text is Whisper's invention. */
export function hasSpeech({ text, language, segments }: SpeechText): boolean {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  if (words.length === 0) return false;
  if (segments.length === 0) return true;
  if (segments.every(({ logprob }) => logprob < GUESS_LOGPROB)) return false;

  const unsure = words.length <= SHORT_WORDS && segments.every(({ noSpeech }) => noSpeech >= UNSURE_NO_SPEECH);
  if (!unsure) return true;
  // A minute of silence is "you you": one for each half minute.
  const withoutRepeats = words.filter((word, i) => word !== words[i - 1]).join(" ");
  return EXPECTED_LANGUAGES.has(language.toLowerCase()) && !INVENTED.has(withoutRepeats);
}
