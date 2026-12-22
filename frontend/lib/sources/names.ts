/**
 * Names in a post by capitalisation, with no model (spec 003 FR-006, FR-012, research R4).
 * Pure: every word list comes in through the `SourceLexicon`.
 */
import type { SourceLexicon } from "@/lib/sources/attribute";
import { splitSentences, withoutListMarker } from "@/lib/sources/text";

const LETTER = /\p{L}/gu;
const CASED_LETTER = /[\p{Lu}\p{Ll}]/gu;
const LEADING_PUNCT = /^[^\p{L}\p{N}]+/u;
const TRAILING_PUNCT = /[^\p{L}\p{N}]+$/u;
const POSSESSIVE = /['’]s$/u;
const QUOTE_START = /^["'“‘«(]/u;
const UPPER_START = /^\p{Lu}/u;
const SOURCE_WORD = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;

/**
 * True when at least half the letters have case (Latin, Cyrillic, Greek…). Scripts without case
 * (Devanagari, Han, Arabic…) give no capitalisation signal, so names are not looked for there.
 */
export function hasCasedScript(text: string): boolean {
  const letters = text.match(LETTER)?.length ?? 0;
  const cased = text.match(CASED_LETTER)?.length ?? 0;
  return letters > 0 && cased * 2 >= letters;
}

/** Lowercase, outer punctuation and a final possessive removed: "Ana's," → "ana". */
export function nameKey(name: string): string {
  return bare(name).toLowerCase();
}

function bare(token: string): string {
  return token.replace(LEADING_PUNCT, "").replace(TRAILING_PUNCT, "").replace(POSSESSIVE, "").replace(TRAILING_PUNCT, "");
}

const TWO_LETTER_ACRONYM = /^\p{Lu}{2}$/u;

function isCandidate(word: string, atStart: boolean, lexicon: SourceLexicon): boolean {
  if (!UPPER_START.test(word) || lexicon.notNames.has(word) || TWO_LETTER_ACRONYM.test(word)) return false;
  if (!atStart) return true;
  // "No-shows dropped": a hyphenated opener is judged by its first part.
  return !lexicon.sentenceStart.has((word.split("-")[0] ?? word).toLowerCase());
}

function namesInSentence(sentence: string, lexicon: SourceLexicon): string[] {
  const found: string[] = [];
  let current: string[] = [];
  let atStart = true;
  const close = (): void => {
    if (current.length > 0) found.push(current.join(" "));
    current = [];
  };

  for (const raw of withoutListMarker(sentence).split(/\s+/)) {
    const word = bare(raw);
    // A bullet or a dash leaves the next word at the start of the sentence.
    if (!word) continue;
    if (raw.startsWith("#") || LEADING_PUNCT.test(raw)) close();
    const start = atStart || QUOTE_START.test(raw);
    if (!raw.startsWith("#") && isCandidate(word, start, lexicon)) current.push(word);
    else close();
    // Anything after the word (a comma, a possessive, a colon) ends the name.
    if (word !== raw.replace(LEADING_PUNCT, "")) close();
    atStart = raw.endsWith(":");
  }
  close();
  return found;
}

/** Names as written, possessive dropped, consecutive capitalised words joined; deduped by key, first appearance first. */
export function namesIn(text: string, lexicon: SourceLexicon): string[] {
  if (!hasCasedScript(text)) return [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const sentence of splitSentences(text)) {
    for (const name of namesInSentence(sentence, lexicon)) {
      const key = nameKey(name);
      if (!seen.has(key)) {
        seen.add(key);
        names.push(name);
      }
    }
  }
  return names;
}

/** A source's whole words, lowercased with possessives dropped, for checking names against it. */
export function nameWords(source: string): Set<string> {
  const words = new Set<string>();
  for (const [word] of source.toLowerCase().matchAll(SOURCE_WORD)) words.add(word.replace(POSSESSIVE, ""));
  return words;
}

/** True when one source holds every word of the name as a whole word, in any case. */
export function isNameSourced(name: string, sourceWords: readonly ReadonlySet<string>[]): boolean {
  const parts = nameKey(name).split(" ");
  return sourceWords.some((words) => parts.every((part) => words.has(part)));
}

/** Names in `text` that no source holds, as written, first appearance first. */
export function unsupportedNames(text: string, sources: readonly string[], lexicon: SourceLexicon): string[] {
  const sourceWords = sources.map(nameWords);
  return namesIn(text, lexicon).filter((name) => !isNameSourced(name, sourceWords));
}

/** Names worth a second look before publishing, as `namesIn` finds them, minus places: a city never identifies a client. */
export function namesToConfirm(text: string, lexicon: SourceLexicon): string[] {
  return namesIn(text, lexicon).filter((name) => !lexicon.places.has(nameKey(name)));
}
