/**
 * The junk filter: decides whether a paste is a post before anything is scored or sent to a model.
 * Pure and deterministic: text shape only, no network, no model. Rules and word lists are injected data.
 */

/** Why a paste was refused. Each reason has exactly one message in lib/gate/copy.ts. */
export type RefusalReason = "gibberish" | "repetition" | "no-words" | "bare-link" | "code" | "abuse";

/** The gate's answer for one paste. Never holds the text itself. */
export type Verdict = { kind: "post" } | { kind: "not-english" } | { kind: "refused"; reason: RefusalReason };

/** Thresholds for the rules. Data only; first values in lib/gate/rules.ts (research R2). */
export interface GateRules {
  /** Below this share of letters (incl. combining marks) among non-space characters: no-words. */
  minLetterShare: number;
  /** At most this many distinct letters in the whole text: repetition. */
  maxDistinctLetters: number;
  /** With at least this many tokens, one token above repeatTopTokenShare of them: repetition. */
  repeatMinTokens: number;
  repeatTopTokenShare: number;
  /** A paste with a link and fewer word tokens than this outside links: bare-link. */
  linkMinWords: number;
  /** At least this many non-empty lines, and at least codeLineShare of them code-shaped: code. */
  codeMinLines: number;
  codeLineShare: number;
  /** Below this share of Latin letters among letters: not-english. */
  minLatinShare: number;
  /** Both below: gibberish (few common words and few pronounceable tokens). */
  gibberishMaxCommonShare: number;
  gibberishMaxPronounceableShare: number;
  /** At least this many insult hits in total: abuse, even when not aimed. */
  abuseMinHits: number;
}

/** Word lists for the rules. Data only; composed in lib/gate/defaults.ts. */
export interface GateWords {
  /** Common English words; their share tells English prose from a keyboard mash. */
  common: ReadonlySet<string>;
  /** Insults and slurs, lower case, whole words. */
  insults: ReadonlySet<string>;
  /** Words that aim a phrase at the reader or a group. */
  targets: ReadonlySet<string>;
}

const POST: Verdict = { kind: "post" };
const refuse = (reason: RefusalReason): Verdict => ({ kind: "refused", reason });

// Letters include combining marks: Devanagari vowel signs are \p{M} (research R2).
const LETTER = /[\p{L}\p{M}]/u;
const LETTERS = /[\p{L}\p{M}]/gu;
const LATIN_LETTERS = /[\p{Script=Latin}]/gu;
const URL = /\b(?:https?:\/\/|www\.)\S+/giu;
const TOKEN = /[\p{L}\p{M}\p{N}'’]+/gu;
const VOWEL = /[aeiou]/i;
const CONSONANT_RUN = /[b-df-hj-np-tv-z]{4,}/i;
const LINE_COMMENT = /(?:^|\s)\/\/.*$/;
const CODE_START = /^(?:const|let|function|import|export|return)\b/;
const CODE_END = /[;{}]$/;

/** Word tokens: runs of letters, marks, digits and apostrophes that hold at least one letter, lower case. */
function tokensOf(text: string): string[] {
  return (text.match(TOKEN) ?? []).filter((token) => LETTER.test(token)).map((token) => token.toLowerCase());
}

function share(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

function isNoWords(text: string, rules: GateRules): boolean {
  const visible = text.replace(/\s/gu, "");
  return share((visible.match(LETTERS) ?? []).length, [...visible].length) < rules.minLetterShare;
}

function isRepetition(text: string, tokens: readonly string[], rules: GateRules): boolean {
  const distinctLetters = new Set(text.toLowerCase().match(LETTERS) ?? []);
  if (distinctLetters.size <= rules.maxDistinctLetters) return true;
  if (tokens.length < rules.repeatMinTokens) return false;
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return share(Math.max(...counts.values()), tokens.length) > rules.repeatTopTokenShare;
}

function isBareLink(text: string, rules: GateRules): boolean {
  const outsideLinks = text.replace(URL, " ");
  return outsideLinks !== text && tokensOf(outsideLinks).length < rules.linkMinWords;
}

function isCodeLine(line: string): boolean {
  const bare = line.replace(LINE_COMMENT, "").trim();
  return bare.length > 0 && (CODE_END.test(bare) || bare.includes("=>") || CODE_START.test(bare));
}

function isCode(text: string, rules: GateRules): boolean {
  const lines = text.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length < rules.codeMinLines) return false;
  return share(lines.filter(isCodeLine).length, lines.length) >= rules.codeLineShare;
}

function isLatin(text: string, rules: GateRules): boolean {
  const letters = (text.match(LETTERS) ?? []).length;
  return share((text.match(LATIN_LETTERS) ?? []).length, letters) >= rules.minLatinShare;
}

function isGibberish(tokens: readonly string[], rules: GateRules, words: GateWords): boolean {
  if (tokens.length === 0) return false;
  const common = tokens.filter((token) => words.common.has(token)).length;
  const pronounceable = tokens.filter((token) => VOWEL.test(token) && !CONSONANT_RUN.test(token)).length;
  return (
    share(common, tokens.length) < rules.gibberishMaxCommonShare &&
    share(pronounceable, tokens.length) < rules.gibberishMaxPronounceableShare
  );
}

/** Rules run in a fixed order; the first that fires wins. When no rule is sure, it's a post (FR-004). */
export function classifyPost(text: string, rules: GateRules, words: GateWords): Verdict {
  const tokens = tokensOf(text);
  if (isNoWords(text, rules)) return refuse("no-words");
  if (isRepetition(text, tokens, rules)) return refuse("repetition");
  if (isBareLink(text, rules)) return refuse("bare-link");
  if (isCode(text, rules)) return refuse("code");
  if (isLatin(text, rules) && isGibberish(tokens, rules, words)) return refuse("gibberish");
  return POST;
}
