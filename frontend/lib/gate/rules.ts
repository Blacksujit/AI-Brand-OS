/** First thresholds for the junk filter, measured on the probe set (specs/002-junk-filter/research.md R2). Data only. */
import type { GateRules } from "@/lib/gate/classify";

export const GATE_RULES: GateRules = {
  minLetterShare: 0.3,
  maxDistinctLetters: 3,
  repeatMinTokens: 5,
  repeatTopTokenShare: 0.5,
  linkMinWords: 5,
  codeMinLines: 3,
  codeLineShare: 0.5,
  minLatinShare: 0.5,
  gibberishMaxCommonShare: 0.05,
  gibberishMaxPronounceableShare: 0.5,
  keyRunMinLetters: 3,
  abuseMinHits: 3,
};
