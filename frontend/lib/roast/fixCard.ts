/**
 * The before-and-after share card for a finished rewrite. Server only (card.ts signs with node:crypto).
 * Only phrases from our own lists go on the card, so a user can't put their own text on our domain through it.
 */
import { FIX_PHRASE_LENGTH_MAX, FIX_PHRASES_MAX, type CardPayload } from "@/lib/roast/card";
import type { GenericnessReport } from "@/lib/voice/genericness";
import type { FixShare } from "@/lib/fix/schema";

/** Signals whose hits are entries of our phrase lists (findCliches returns the list entry, not the post's text). */
const LIST_SIGNALS: ReadonlySet<string> = new Set(["Stock phrases", "Common sayings"]);

/** Up to FIX_PHRASES_MAX listed phrases from the draft that the rewrite no longer has. */
export function cutPhrases(before: GenericnessReport, after: GenericnessReport): string[] {
  const kept = new Set(after.signals.filter((s) => LIST_SIGNALS.has(s.label)).flatMap((s) => s.hits));
  const cut = before.signals
    .filter((s) => LIST_SIGNALS.has(s.label))
    .flatMap((s) => s.hits)
    .filter((phrase) => !kept.has(phrase) && phrase.length <= FIX_PHRASE_LENGTH_MAX);
  return [...new Set(cut)].slice(0, FIX_PHRASES_MAX);
}

/**
 * The signed fix card and the phrases on it, or null when there is nothing worth sharing: no signer,
 * the score didn't drop, or no listed phrase was cut (the card would have nothing to cross out).
 */
export function fixShare(
  signer: { sign(payload: CardPayload): string } | null,
  before: GenericnessReport,
  after: GenericnessReport,
): FixShare | null {
  if (!signer || after.score >= before.score) return null;
  const cut = cutPhrases(before, after);
  return cut.length > 0 ? { token: signer.sign({ k: "fix", s: before.score, a: after.score, x: cut }), cut } : null;
}
