/**
 * Which of the author's inputs each sentence of a rewrite came from (spec 003 FR-001, FR-003).
 * Pure: word lists and thresholds come in as a `SourceLexicon`, composed in lib/sources/defaults.ts.
 */
import { isNameSourced, nameKey, namesIn, nameWords } from "@/lib/sources/names";
import { contentWords, numberKey, numbersIn, splitSentences, withoutListMarker } from "@/lib/sources/text";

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
  /** Lowercase places (cities, states, countries): names, but left out of the "OK to publish?" note. */
  places: ReadonlySet<string>;
  /** Start values from research R3, tuned on the fixtures. */
  thresholds: { linkingDetails: number; minSupport: number };
}

/** What one source offers for comparison: built once per source, then reused for every sentence. */
interface SourceDetails {
  ref: SourceRef;
  words: ReadonlySet<string>;
  numbers: ReadonlySet<string>;
  nameWords: ReadonlySet<string>;
}

/** A sentence's details: content words, number keys and names (research R2). */
interface SentenceDetails {
  words: string[];
  numbers: string[];
  names: string[];
  /** Every number token and name as written: the sentence's claims (research R3 step 1). */
  claims: { numbers: string[]; names: string[] };
}

const KIND_ORDER: Record<SourceRef["kind"], number> = { answer: 0, fact: 1, post: 2 };

function refIndex(ref: SourceRef): number {
  return ref.kind === "post" ? 0 : ref.index;
}

function describeSource(source: SourceText, lexicon: SourceLexicon): SourceDetails {
  return {
    ref: source.ref,
    words: contentWords(source.text, lexicon.stopwords),
    numbers: new Set(numbersIn(source.text).map(numberKey)),
    nameWords: nameWords(source.text),
  };
}

function describeSentence(sentence: string, lexicon: SourceLexicon): SentenceDetails {
  const words = contentWords(sentence, lexicon.stopwords);
  const numberTokens = numbersIn(sentence);
  const names = namesIn(sentence, lexicon);
  return {
    words: [...words],
    numbers: [...new Set(numberTokens.map(numberKey))],
    // A one-word name of 4+ letters is already a content word; count it once.
    names: names.filter((name) => name.includes(" ") || !words.has(nameKey(name))),
    claims: { numbers: [...new Set(numberTokens)], names },
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Where a claim first appears as a whole token, so the list reads in sentence order. */
function position(sentence: string, claim: string): number {
  const found = sentence.search(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(claim)}(?![\\p{L}\\p{N}])`, "u"));
  return found === -1 ? sentence.indexOf(claim) : found;
}

/** The sentence's numbers (by key) and names (research R4) that no source holds, as written, in sentence order. */
function unsourcedClaims(
  sentence: string,
  claims: SentenceDetails["claims"],
  knownNumbers: ReadonlySet<string>,
  sourceNameWords: readonly ReadonlySet<string>[],
): string[] {
  const missing = [
    ...claims.numbers.filter((token) => !knownNumbers.has(numberKey(token))),
    ...claims.names.filter((name) => !isNameSourced(name, sourceNameWords)),
  ];
  return missing
    .map((claim) => ({ claim, at: position(sentence, claim) }))
    .sort((a, b) => a.at - b.at)
    .map(({ claim }) => claim);
}

/** Keys of the sentence details this source holds; the prefix keeps words, numbers and names apart. */
function covered(details: SentenceDetails, source: SourceDetails): Set<string> {
  const hits = new Set<string>();
  for (const word of details.words) if (source.words.has(word)) hits.add(`w:${word}`);
  for (const number of details.numbers) if (source.numbers.has(number)) hits.add(`n:${number}`);
  for (const name of details.names) if (isNameSourced(name, [source.nameWords])) hits.add(`p:${nameKey(name)}`);
  return hits;
}

interface Candidate {
  ref: SourceRef;
  hits: Set<string>;
}

/** Most shared details first; ties go answer, fact, post (plan conflict note 4), then lower index. */
function byStrength(a: Candidate, b: Candidate): number {
  return (
    b.hits.size - a.hits.size ||
    KIND_ORDER[a.ref.kind] - KIND_ORDER[b.ref.kind] ||
    refIndex(a.ref) - refIndex(b.ref)
  );
}

/** The best source, plus a second one only when it covers details the first does not (US1 #4). */
function pickSources(ranked: readonly Candidate[]): SourceRef[] {
  const [best, ...rest] = ranked;
  if (!best || best.hits.size === 0) return [];
  let second: Candidate | undefined;
  let secondGain = 0;
  for (const candidate of rest) {
    let gain = 0;
    for (const hit of candidate.hits) if (!best.hits.has(hit)) gain++;
    if (gain > secondGain) {
      second = candidate;
      secondGain = gain;
    }
  }
  return second ? [best.ref, second.ref] : [best.ref];
}

/**
 * One attribution per sentence of the rewrite (research R3): unsourced when a number or name is in
 * no source or no source shares enough details, linking when it carries no claims and too few
 * details, sourced otherwise.
 */
export function attributeSentences(
  rewrite: string,
  sources: readonly SourceText[],
  lexicon: SourceLexicon,
): SentenceAttribution[] {
  const described = sources.map((source) => describeSource(source, lexicon));
  const knownNumbers = new Set(described.flatMap((source) => [...source.numbers]));
  const sourceNameWords = described.map((source) => source.nameWords);
  const { linkingDetails, minSupport } = lexicon.thresholds;

  return splitSentences(rewrite).map((text): SentenceAttribution => {
    const details = describeSentence(withoutListMarker(text), lexicon);
    const total = details.words.length + details.numbers.length + details.names.length;
    const hasClaims = details.claims.numbers.length > 0 || details.claims.names.length > 0;
    if (!hasClaims && total < linkingDetails) return { text, status: "linking", sources: [], unsourced: [] };

    const unsourced = unsourcedClaims(text, details.claims, knownNumbers, sourceNameWords);
    const ranked = described.map((source) => ({ ref: source.ref, hits: covered(details, source) })).sort(byStrength);
    const support = total === 0 ? 0 : (ranked[0]?.hits.size ?? 0) / total;
    const status = unsourced.length === 0 && support >= minSupport ? "sourced" : "unsourced";
    return { text, status, sources: pickSources(ranked), unsourced };
  });
}
