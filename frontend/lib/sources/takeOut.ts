import { numberKey, numbersIn } from "@/lib/sources/text";

/**
 * "Take it out" (spec 007 US2.4, plan ADR-006): removes every sentence holding a number or name the user never gave,
 * and nothing else. Sentences end like `splitSentences` (after . ! ? plus spaces, or at a line break); the breaks
 * between the sentences that stay are kept as written. Text without the item comes back unchanged.
 */


export interface Piece {
  sentence: string;
  gap: string;
}

function pieces(text: string): Piece[] {
  const parts = text.split(/((?<=[.!?])[ \t]+|\n+)/);
  const out: Piece[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    out.push({ sentence: parts[i] ?? "", gap: parts[i + 1] ?? "" });
  }
  return out;
}

function lineBreaks(gap: string): number {
  return gap.split("\n").length - 1;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matcher(item: string): (sentence: string) => boolean {
  if (/\d/.test(item)) {
    const key = numberKey(item);
    return (sentence) => numbersIn(sentence).some((token) => numberKey(token) === key);
  }
  const word = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(item)}(?![\\p{L}\\p{N}])`, "u");
  return (sentence) => word.test(sentence);
}

export function takeOut(text: string, item: string): string {
  const wanted = item.trim();
  if (wanted === "") return text;
  const holds = matcher(wanted);
  return withoutPieces(text, pieces(text), holds);
}

/** `text` without the pieces whose sentence `holds`; unchanged when there are none. */
export function withoutPieces(text: string, all: readonly Piece[], holds: (sentence: string) => boolean): string {
  if (!all.some((piece) => holds(piece.sentence))) return text;

  const kept: Piece[] = [];
  for (const piece of all) {
    if (piece.sentence.trim() !== "" && !holds(piece.sentence)) {
      kept.push({ ...piece });
      continue;
    }
    // A removed sentence's line or paragraph break passes to the sentence before it, so lines don't merge.
    const before = kept[kept.length - 1];
    if (before && lineBreaks(piece.gap) > lineBreaks(before.gap)) before.gap = piece.gap;
  }
  // Each kept sentence keeps the break that followed it; the last one ends the text.
  return kept.map((piece, index) => (index === kept.length - 1 ? piece.sentence : piece.sentence + piece.gap)).join("");
}
