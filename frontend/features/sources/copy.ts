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
  /** Chip text. `givenAt` is the saved fact's date; without it the chip shows the bare kind. `spoken`: the post was said. */
  chip: (ref: SourceRef, { givenAt, spoken = false }: { givenAt?: string; spoken?: boolean } = {}): string => {
    if (ref.kind === "post") return spoken ? "from what you said" : "from your post";
    if (ref.kind === "answer") return "from your answer";
    const date = factDate(givenAt);
    return date ? `from your facts, ${date}` : "from your facts";
  },
  asked: (question: string): string => `You were asked: ${question}`,
  unsourced: "unsourced: check this",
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
