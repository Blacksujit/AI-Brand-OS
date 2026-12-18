/** Composition of the sentence-source heuristics' real data: the one place the word lists and thresholds are joined. */
import type { SourceLexicon } from "@/lib/sources/attribute";
import {
  SOURCE_ACRONYMS,
  SOURCE_DAYS,
  SOURCE_MONTHS,
  SOURCE_PLACES,
  SOURCE_PLATFORMS,
  SOURCE_PRONOUNS,
  SOURCE_SENTENCE_START,
  SOURCE_TITLES,
} from "@/lib/sources/words";
import { SOURCE_COMMON_WORDS } from "@/lib/sources/common-words";
import { GATE_FUNCTION_WORDS } from "@/lib/gate/words";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";

export const SOURCE_LEXICON: SourceLexicon = {
  stopwords: VOICE_STOPWORDS,
  sentenceStart: new Set([
    ...SOURCE_SENTENCE_START,
    ...GATE_FUNCTION_WORDS,
    ...VOICE_STOPWORDS,
    ...SOURCE_COMMON_WORDS.split(" "),
  ]),
  notNames: new Set([...SOURCE_PRONOUNS, ...SOURCE_DAYS, ...SOURCE_MONTHS, ...SOURCE_ACRONYMS, ...SOURCE_PLATFORMS, ...SOURCE_TITLES]),
  places: new Set(SOURCE_PLACES),
  thresholds: { linkingDetails: 3, minSupport: 0.4 },
};
