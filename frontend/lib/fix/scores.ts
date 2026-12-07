import { slopReport } from "@/lib/roast/score";

/**
 * The scores shown with a rewrite. Both are null for a post the English-only score can't read (spec 002 US4: no false
 * 0 → 0). A spoken post has no "before": speech isn't scored for clichés (spec 006 ADR-003).
 */
export function rewriteScores(
  original: string,
  rewrite: string,
  { scorable, spoken }: { scorable: boolean; spoken: boolean },
): { before: number | null; after: number | null } {
  if (!scorable) return { before: null, after: null };
  return { before: spoken ? null : slopReport(original).score, after: slopReport(rewrite).score };
}
