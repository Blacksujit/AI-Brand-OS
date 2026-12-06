import { scoreGenericness, type GenericnessReport } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";

/**
 * The slop score of a post: the one function behind the roast's score and the rewrite's
 * before/after, so the two can't drift apart (spec 003 FR-008, plan ADR-007).
 */
export function slopReport(post: string): GenericnessReport {
  return scoreGenericness(post, AI_CLICHE_LEXICON);
}
