/**
 * Which of the author's inputs each sentence of a rewrite came from (spec 003 FR-001, FR-003).
 * Pure: word lists and thresholds come in as a `SourceLexicon`, composed in lib/sources/defaults.ts.
 */

/** Which of the author's inputs a source is. Indexes point into the rewrite request's arrays. */
export type SourceRef =
  | { kind: "post" }
  | { kind: "answer"; index: number }
  | { kind: "fact"; index: number };

/** One source's text, labelled. Voice exemplars are never sources (FR-004). */
export interface SourceText {
  ref: SourceRef;
  text: string;
}

export type SentenceStatus = "sourced" | "unsourced" | "linking";

/** One sentence of the delivered main post. */
export interface SentenceAttribution {
  /** As it appears in the rewrite, trimmed. */
  text: string;
  status: SentenceStatus;
  /** 0–2. Sourced: the chips. Unsourced: best partial matches, for hover text. Linking: empty. */
  sources: SourceRef[];
  /** Numbers and names in this sentence found in no source, as written. Empty unless unsourced. */
  unsourced: string[];
}

/** Word lists and thresholds the heuristics need. */
export interface SourceLexicon {
  /** Lowercase words that carry no detail. */
  stopwords: ReadonlySet<string>;
  /** Lowercase words that are not names at the start of a sentence. */
  sentenceStart: ReadonlySet<string>;
  /** Exact-case tokens never treated as names: I, days, months, acronyms, platforms. */
  notNames: ReadonlySet<string>;
  /** Start values from research R3, tuned on the fixtures. */
  thresholds: { linkingDetails: number; minSupport: number };
}
