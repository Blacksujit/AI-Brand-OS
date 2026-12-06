/** Composition of the junk filter's real data: the one place the word lists and thresholds are joined. */
import type { GateRules, GateWords } from "@/lib/gate/classify";
import { GATE_RULES } from "@/lib/gate/rules";
import { GATE_FUNCTION_WORDS, GATE_INSULTS, GATE_KEY_ROWS, GATE_TARGETS } from "@/lib/gate/words";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";

export const DEFAULT_GATE_RULES: GateRules = GATE_RULES;

export const DEFAULT_GATE_WORDS: GateWords = {
  common: new Set([...GATE_FUNCTION_WORDS, ...VOICE_STOPWORDS]),
  insults: new Set(GATE_INSULTS),
  targets: new Set(GATE_TARGETS),
  keyRows: GATE_KEY_ROWS,
};
