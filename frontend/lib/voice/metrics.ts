/** Default text measures for the voice fingerprint: the same scorer and word lists as the Slop Score. */
import type { VoiceMetrics } from "@/lib/voice/fingerprint";
import { coefficientOfVariation, findCliches, sentenceLengths } from "@/lib/voice/genericness";
import { slopReport } from "@/lib/roast/score";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";
import { COMMON_SAYINGS } from "@/lib/voice/sayings";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";

export const DEFAULT_VOICE_METRICS: VoiceMetrics = {
  sentenceLengths,
  variation: coefficientOfVariation,
  cliches: (text) => findCliches(text, [...AI_CLICHE_LEXICON, ...COMMON_SAYINGS]),
  genericScore: (text) => slopReport(text).score,
  stopwords: VOICE_STOPWORDS,
};
