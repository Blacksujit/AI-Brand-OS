import type { FixRewriteResponse } from "@/lib/fix/schema";
import { takeOut, withoutPieces } from "@/lib/sources/takeOut";
import { sentencePieces, splitSentences } from "@/lib/sources/text";

/** What still has no source in the text on screen (spec 038 "Post waits for its sources"). */
export interface OpenSources {
  /** Numbers and names the author never gave. */
  items: string[];
  /** Whole lines traced to nothing. A line already flagged for one of `items` is not repeated here. */
  lines: string[];
}

/** Only what is still in `text` counts: taking a line out, or rewording it, closes it. */
export function openSources(text: string, result: Pick<FixRewriteResponse, "unsupported" | "sentences">): OpenSources {
  const items = result.unsupported.filter((item) => takeOut(text, item) !== text);
  const present = new Set(splitSentences(text));
  const lines = result.sentences
    .filter((sentence) => sentence.status === "unsourced" && present.has(sentence.text))
    .map((sentence) => sentence.text)
    .filter((line) => !items.some((item) => takeOut(line, item) !== line));
  return { items, lines: [...new Set(lines)] };
}

/** Removes a whole line, and nothing else. */
export function cutLine(text: string, line: string): string {
  return withoutPieces(text, sentencePieces(text), (sentence) => sentence.trim() === line);
}
