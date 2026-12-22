/**
 * Text helpers shared by the rewrite checks and sentence sources: what a sentence, a number and a
 * content word are (spec 003 research R1, R2). Pure, no value imports; word lists are passed in.
 */

// No break after a title, "vs.", "e.g.", "i.e.", "Inc.", "Ltd.", a single capital initial ("A. Rao") or a list
// number at a line start ("2. Billing moved"). Lists stop at 20, so a line opening with "40." still ends there.
const SENTENCE_BREAK = /(?<=[.!?])(?<!(?:^|\n)[ \t]*(?:1?\d|20)\.)(?<!\b(?:Dr|Mr|Mrs|Ms|Prof|Sr|Jr|St|vs|Inc|Ltd|e\.g|i\.e)\.)(?<!\b[A-Z]\.)\s+|\n+/;

/** Sentences split after `.`, `!` or `?` plus whitespace and at every line break; trimmed, empty pieces dropped. */
export function splitSentences(text: string): string[] {
  return text
    .split(SENTENCE_BREAK)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** The same sentences untrimmed, each with the whitespace that followed it, so the text can be put back together. */
export function sentencePieces(text: string): { sentence: string; gap: string }[] {
  const out: { sentence: string; gap: string }[] = [];
  let from = 0;
  for (const found of text.matchAll(new RegExp(SENTENCE_BREAK.source, "g"))) {
    out.push({ sentence: text.slice(from, found.index), gap: found[0] });
    from = found.index + found[0].length;
  }
  out.push({ sentence: text.slice(from), gap: "" });
  return out;
}

const NUMBER = /\d[\d,]*(?:\.\d+)?%?/g;
const LIST_MARKER = /^(\s*)\d+[.)]\s/gm;
/** The same marker drawn as emoji keys ("1️⃣"): the digit, an optional variation selector, the key. */
const EMOJI_MARKER = /^(\s*)(?:\d\uFE0F?\u20E3)+/gm;
const OPENING_MARKER = /^\s*(?:(?:1?\d|20)[.)](?=\s|$)|(?:\d\uFE0F?\u20E3)+)\s*/;

/** Number tokens as written, skipping list markers such as "1.", "2)" or "3️⃣" at a line start. */
export function numbersIn(text: string): string[] {
  return text.replace(LIST_MARKER, "$1").replace(EMOJI_MARKER, "$1").match(NUMBER) ?? [];
}

/** One sentence without the list number it opens with: "1. We moved" gives "We moved", a bare "1." gives "". */
export function withoutListMarker(sentence: string): string {
  return sentence.replace(OPENING_MARKER, "");
}

/** Comparison key for a number: thousands commas, a trailing % and a zero decimal are ignored. */
export function numberKey(token: string): string {
  return token.replace(/[,%]/g, "").replace(/\.0+$/, "");
}

/** Letter runs (combining marks included, so Devanagari words stay whole) with inner apostrophes or hyphens. */
const WORD = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;
const MIN_WORD_LENGTH = 4;
const MIN_STEM_LENGTH = 3;
const POSSESSIVE = /['’]s$/;
const SUFFIXES = ["ies", "ing", "ed", "es", "s"] as const;
/** Doubled endings that are part of the word ("staff", "bill"), not added by a suffix ("shipped"). */
const NATURAL_DOUBLES = new Set(["l", "s", "f", "z"]);
/** A final "s" after these is part of the word ("process", "status", "analysis"), not a plural. */
const NOT_PLURAL_BEFORE_S = new Set(["s", "u", "i"]);

/** Drops a silent final "e" so "move"/"moved" and "release"/"releases" meet at one key. */
function withoutFinalE(stemmed: string): string {
  return stemmed.endsWith("e") && stemmed.length - 1 >= MIN_STEM_LENGTH ? stemmed.slice(0, -1) : stemmed;
}

function stem(word: string): string {
  const base = word.replace(POSSESSIVE, "");
  for (const suffix of SUFFIXES) {
    if (!base.endsWith(suffix)) continue;
    const cut = base.slice(0, -suffix.length);
    if (cut.length < MIN_STEM_LENGTH) continue;
    if (suffix === "ies") return `${cut}y`;
    if (suffix === "s" && NOT_PLURAL_BEFORE_S.has(cut.at(-1) as string)) return withoutFinalE(base);
    const last = cut.at(-1) as string;
    const doubled = (suffix === "ing" || suffix === "ed") && cut.at(-2) === last && !NATURAL_DOUBLES.has(last);
    return withoutFinalE(doubled && cut.length - 1 >= MIN_STEM_LENGTH ? cut.slice(0, -1) : cut);
  }
  return withoutFinalE(base);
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
