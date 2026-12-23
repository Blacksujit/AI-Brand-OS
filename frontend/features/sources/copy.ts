/** UI copy for sentence sources (spec 003): chips, the summary line, the edited line and the name note. Data and formatters only. */
import type { SourceRef } from "@/lib/sources/attribute";

const FACT_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** "3 Dec" from an ISO date, or null when it can't be read. */
function factDate(givenAt: string | undefined): string | null {
  if (!givenAt) return null;
  const time = Date.parse(givenAt);
  return Number.isNaN(time) ? null : FACT_DATE.format(time);
}

export const SOURCES_COPY = {
  listLabel: "Where each sentence came from",
  /** Chip text. `givenAt` is the saved fact's date; without it the chip shows the bare kind. */
  chip: (ref: SourceRef, givenAt?: string): string => {
    if (ref.kind === "post") return "from your post";
    if (ref.kind === "answer") return "from your answer";
    const date = factDate(givenAt);
    return date ? `from your facts, ${date}` : "from your facts";
  },
  asked: (question: string): string => `You were asked: ${question}`,
  unsourced: "unsourced: check this",
  /** The finished post's sheet (spec 038): the lines, the cards their threads reach, and the lines that reach none. */
  postLabel: "Your post, line by line",
  /** `known` is false when this tab no longer has the words. */
  cardLabel: (kind: SourceRef["kind"], known: boolean): string => {
    if (kind === "post") return known ? "Your draft said" : "From your draft";
    if (kind === "answer") return known ? "You said" : "From your answer";
    return known ? "Your saved fact" : "From a saved fact";
  },
  saysWho: "says who?",
  cut: "Cut it",
  cutLabel: (line: string): string => `Cut it: ${line}`,
  noSource: (items: readonly string[]): string =>
    items.length > 0 ? `You didn't tell us ${items.join(" or ")}.` : "We couldn't trace this line to anything you told us.",
  /** Hover text on a red row: the sources it partly matches. */
  closest: (labels: readonly string[]): string => `Partly matches: ${labels.join(", ")}`,
  summary: (toCheck: number): string =>
    toCheck === 0
      ? "Every sentence was traced to your words."
      : `${toCheck} ${toCheck === 1 ? "sentence" : "sentences"} to check`,
  edited: "Sources show the rewrite as written; your edits aren't checked.",
  /** The note above Post (FR-007): a reminder, never a block. */
  nameNote: (names: readonly string[]): string => `Contains a name: ${names.join(", ")}. OK to publish?`,
} as const;
