import { scoreGenericness, type GenericnessReport } from "@/lib/voice/genericness";
import { AI_CLICHE_LEXICON } from "@/lib/voice/lexicon";
import { COMMON_SAYINGS } from "@/lib/voice/sayings";

/**
 * The slop score of a post: the one function behind every score we show (live, roast, rewrite before/after,
 * Studio, voice), so they can't drift apart (spec 003 FR-008, spec 008 FR-005).
 */
export function slopReport(post: string): GenericnessReport {
  return scoreGenericness(post, AI_CLICHE_LEXICON, COMMON_SAYINGS);
}
