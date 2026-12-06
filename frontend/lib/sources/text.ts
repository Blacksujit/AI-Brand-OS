/**
 * Text helpers shared by the rewrite checks and sentence sources: what a sentence, a number and a
 * content word are (spec 003 research R1, R2). Pure, no value imports; word lists are passed in.
 */

const SENTENCE_BREAK = /(?<=[.!?])\s+|\n+/;

/** Sentences split after `.`, `!` or `?` plus whitespace and at every line break; trimmed, empty pieces dropped. */
export function splitSentences(text: string): string[] {
  return text
    .split(SENTENCE_BREAK)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

const NUMBER = /\d[\d,]*(?:\.\d+)?%?/g;
const LIST_MARKER = /^(\s*)\d+[.)]\s/gm;

/** Number tokens as written, skipping list markers such as "1." or "2)" at a line start. */
export function numbersIn(text: string): string[] {
  return text.replace(LIST_MARKER, "$1").match(NUMBER) ?? [];
}

/** Comparison key for a number: thousands commas, a trailing % and a zero decimal are ignored. */
export function numberKey(token: string): string {
  return token.replace(/[,%]/g, "").replace(/\.0+$/, "");
}

/** Letter runs (combining marks included, so Devanagari words stay whole) with inner apostrophes or hyphens. */
const WORD = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;
const MIN_WORD_LENGTH = 4;
const MIN_STEM_LENGTH = 4;
const POSSESSIVE = /['’]s$/;
const SUFFIXES = ["ing", "ed", "es", "s"] as const;
/** Doubled endings that are part of the word ("staff", "bill"), not added by a suffix ("shipped"). */
const NATURAL_DOUBLES = new Set(["l", "s", "f", "z"]);

function stem(word: string): string {
  const base = word.replace(POSSESSIVE, "");
  for (const suffix of SUFFIXES) {
    if (!base.endsWith(suffix)) continue;
    const cut = base.slice(0, -suffix.length);
    if (cut.length < MIN_STEM_LENGTH) return base;
    const last = cut.at(-1) as string;
    const doubled = (suffix === "ing" || suffix === "ed") && cut.at(-2) === last && !NATURAL_DOUBLES.has(last);
    return doubled && cut.length - 1 >= MIN_STEM_LENGTH ? cut.slice(0, -1) : cut;
  }
  return base;
}

/**
 * Distinct content words: 4+ letters, not stopwords, lowercased and lightly stemmed so "shipped"
 * and "ship", or "clients" and "client", give the same key; "Ana's" gives "ana".
 */
export function contentWords(text: string, stopwords: ReadonlySet<string>): Set<string> {
  const found = new Set<string>();
  for (const [token] of text.toLowerCase().matchAll(WORD)) {
    if (token.length < MIN_WORD_LENGTH || stopwords.has(token)) continue;
    const key = stem(token);
    if (!stopwords.has(key)) found.add(key);
  }
  return found;
}
