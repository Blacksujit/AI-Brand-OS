# Data Model: Source per Sentence

**Feature**: `003-source-per-sentence` | **Plan**: [plan.md](./plan.md)

Nothing is stored (spec MUST NOT). These are the in-memory and wire types.

## Server / pure core (`lib/sources/attribute.ts`)

```ts
/** Which of the author's inputs a source is. Indexes point into the rewrite request's arrays. */
export type SourceRef =
  | { kind: "post" }
  | { kind: "answer"; index: number } // into request.answers
  | { kind: "fact"; index: number };  // into request.facts (after the free cut, same order)

/** One source's text, labelled. Voice exemplars are never SourceTexts (FR-004). */
export interface SourceText {
  ref: SourceRef;
  text: string;
}

export type SentenceStatus = "sourced" | "unsourced" | "linking";

/** One sentence of the delivered main post (FR-001, FR-003). */
export interface SentenceAttribution {
  /** As it appears in the rewrite, trimmed. */
  text: string;
  status: SentenceStatus;
  /** 0–2. Sourced: the chips. Unsourced: best partial matches, for hover text. Linking: empty. */
  sources: SourceRef[];
  /** Numbers and names in this sentence found in no source, as written. Empty unless unsourced. */
  unsourced: string[];
}

/** Word lists the heuristics need. Injected; composed in lib/sources/defaults.ts. */
export interface SourceLexicon {
  /** Lowercase words that carry no detail (VOICE_STOPWORDS). */
  stopwords: ReadonlySet<string>;
  /** Lowercase words that are not names at the start of a sentence. */
  sentenceStart: ReadonlySet<string>;
  /** Exact-case tokens never treated as names: I, days, months, acronyms, platforms. */
  notNames: ReadonlySet<string>;
  /** Start values from research R3; tuned on fixtures. */
  thresholds: { linkingDetails: number; minSupport: number };
}
```

Rules:
- `sources.length <= 2` always.
- `status === "linking"` ⇒ `sources` and `unsourced` are empty.
- `status === "sourced"` ⇒ `unsourced` is empty and `sources.length >= 1`.
- `unsourced.length > 0` ⇒ `status === "unsourced"`.
- Sentences are in rewrite order, and their texts in order reproduce the rewrite's sentences
  (R1 split).

## Coach (`lib/fix/coach.ts`, `lib/prompts/fix.ts`)

```ts
export interface RewriteProblems {
  numbers: string[];
  names: string[];            // NEW
  paragraphs?: number;
  voice?: { after: number; baseline: number };
}

export interface RewriteOutcome {
  post: string;
  versions: ChannelVersion[];
  /** Invented numbers, then invented names, across post and versions; deduped. */
  unsupported: string[];
  sentences: SentenceAttribution[]; // NEW, main post only
  /** Every name in the main post, sourced or not, first-appearance order (FR-007). */
  names: string[];                  // NEW
}
```

## Wire (`lib/fix/schema.ts`)

`FixRewriteResponse` gains `sentences: SentenceAttribution[]` and `names: string[]`
(contracts/api.md). Types are imported from `lib/sources/attribute.ts` with `import type`.

## Browser state (`features/redpen/components/RedPenFlow.tsx`)

| State | Type | Set when | Used for |
|---|---|---|---|
| `rewriteAnswers` (exists, spec 001) | `FixAnswer[]` | a rewrite succeeds | answer chip → its `ask` |
| `rewriteFacts` (new) | `Fact[]` | a rewrite succeeds; the facts sent, in request order | fact chip → `givenAt` |
| `text` (exists) | `string` | author edits | `text !== result.post` shows the edited line (FR-009) |

A chip whose index has no matching entry (should not happen) shows its kind without detail
("from your answer"), never an error.
