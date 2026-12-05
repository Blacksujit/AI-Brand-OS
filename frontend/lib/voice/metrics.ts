/** Default text measures for the voice fingerprint: the same scorer and lexicon as the Slop Score. */
import type { VoiceMetrics } from "@/lib/voice/fingerprint";
import { coefficientOfVariation, findCliches, scoreGenericness, sentenceLengths } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";

export const DEFAULT_VOICE_METRICS: VoiceMetrics = {
  sentenceLengths,
  variation: coefficientOfVariation,
  cliches: (text) => findCliches(text, AI_CLICHE_LEXICON),
  genericScore: (text) => scoreGenericness(text, AI_CLICHE_LEXICON).score,
  stopwords: VOICE_STOPWORDS,
};
