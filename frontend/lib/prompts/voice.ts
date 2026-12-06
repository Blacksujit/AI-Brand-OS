/**
 * Prompt section that makes a rewrite sound like the author, from their voice fingerprint.
 * Spec: docs/mvp/05_V2_SPEC.md §2.3, §6.1.
 */
import type { RewriteVoice } from "@/lib/voice/fingerprint";

export const VOICE_PROMPT_VERSION = "voice-1";

const EVEN_RHYTHM_CV = 0.35;

function quoteList(items: readonly string[]): string {
  return items.map((item) => `"${item}"`).join(", ");
}

/** Appended to the user prompt when the author saved a voice profile. `factSources` names where facts may come from. */
export function buildVoiceSection(voice: RewriteVoice, factSources = "the original post and the answers"): string {
  const { stats } = voice;
  const rhythm = stats.sentenceCv < EVEN_RHYTHM_CV ? "fairly even sentence lengths" : "a mix of short and long sentences";
  const style = [
    `- Sentences average about ${Math.round(stats.avgSentenceWords)} words, with ${rhythm}.`,
    `- About ${Math.round(stats.shortLineRatio * 100)}% of their lines are short (8 words or fewer).`,
  ];
  if (stats.openers.length > 0) style.push(`- They tend to open posts like: ${quoteList(stats.openers)}. Open the way they do, without copying the words.`);
  if (stats.signatureWords.length > 0) style.push(`- Words they actually use: ${stats.signatureWords.join(", ")}. Prefer these over synonyms when they fit.`);
  if (stats.avoidWords.length > 0) style.push(`- Their examples contain stock phrases. Never copy these: ${quoteList(stats.avoidWords)}.`);

  const examples = voice.exemplars.map((post, index) => `### Example ${index + 1}\n${post}`).join("\n\n");
  return `## The author's voice
Write so the post sounds like the examples below: their rhythm, word choice, how they open and close.
The examples are for VOICE ONLY. Never take facts, numbers, names, clients or stories from them; facts come only from ${factSources}.
${style.join("\n")}

${examples}`;
}

/** Retry note when the draft read more generic than the author's own posts. */
export function voiceRetryNote(after: number, baseline: number): string {
  return `- It scored ${after} on our generic-writing scale; the author's own posts score ${baseline}. Write closer to their examples: their words, their sentence lengths, no stock phrases.`;
}
