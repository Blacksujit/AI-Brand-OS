/**
 * Deterministic "how AI-generic does this read" score. Pure: no imports, word lists injected.
 * 0 = reads human and specific, 100 = reads like a template.
 */

export interface GenericnessSignal {
  label: string;
  hits: string[];
  points: number;
}

export interface GenericnessReport {
  score: number;
  verdict: "human" | "mixed" | "generic";
  signals: GenericnessSignal[];
}

const MAX_SCORE = 100;
const CLICHE_POINTS = 8;
const CLICHE_CAP = 48;
const SAYING_POINTS = 8;
const SAYING_CAP = 24;
const EM_DASH_POINTS = 3;
const EM_DASH_CAP = 12;
const HASHTAG_THRESHOLD = 3;
const HASHTAG_POINTS = 10;
const EMOJI_BULLET_POINTS = 10;
const NO_NUMBERS_POINTS = 10;
const MIN_WORDS_FOR_SPECIFICITY = 40;
const UNIFORM_RHYTHM_POINTS = 10;
const MIN_SENTENCES_FOR_RHYTHM = 5;
const UNIFORM_RHYTHM_CV = 0.25;

const EMOJI_LINE_START = /^\s*(\p{Extended_Pictographic}|[✅➡️👉🚀🔥💡])/u;

/** Regex source for a phrase. Phones and Word type ’ where the lists have ', so either one matches. */
export function phraseSource(phrase: string): string {
  return phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]");
}

export function findCliches(text: string, lexicon: readonly string[]): string[] {
  const lower = text.toLowerCase();
  return lexicon.filter((phrase) => new RegExp(`(?<!\\w)${phraseSource(phrase.toLowerCase())}(?!\\w)`).test(lower));
}

export function sentenceLengths(text: string): number[] {
  return text
    .split(/[.!?]+\s|\n+/)
    .map((s) => s.trim().split(/\s+/).filter(Boolean).length)
    .filter((n) => n > 0);
}

export function coefficientOfVariation(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

export function scoreGenericness(
  text: string,
  lexicon: readonly string[],
  sayings: readonly string[] = [],
): GenericnessReport {
  const signals: GenericnessSignal[] = [];

  const cliches = findCliches(text, lexicon);
  if (cliches.length > 0) {
    signals.push({
      label: "Stock AI phrases",
      hits: cliches,
      points: Math.min(cliches.length * CLICHE_POINTS, CLICHE_CAP),
    });
  }

  const saidBefore = findCliches(text, sayings);
  if (saidBefore.length > 0) {
    signals.push({
      label: "Common sayings",
      hits: saidBefore,
      points: Math.min(saidBefore.length * SAYING_POINTS, SAYING_CAP),
    });
  }

  const emDashes = (text.match(/—/g) ?? []).length;
  if (emDashes > 0) {
    signals.push({ label: "Em dashes", hits: [`${emDashes}×`], points: Math.min(emDashes * EM_DASH_POINTS, EM_DASH_CAP) });
  }

  const hashtags = text.match(/#[A-Za-z]\w*/g) ?? [];
  if (hashtags.length >= HASHTAG_THRESHOLD) {
    signals.push({ label: "Hashtag pile", hits: hashtags.slice(0, 5), points: HASHTAG_POINTS });
  }

  const emojiBullets = text.split("\n").filter((line) => EMOJI_LINE_START.test(line)).length;
  if (emojiBullets >= 2) {
    signals.push({ label: "Emoji bullet list", hits: [`${emojiBullets} lines`], points: EMOJI_BULLET_POINTS });
  }

  const words = text.split(/\s+/).filter(Boolean).length;
  if (words >= MIN_WORDS_FOR_SPECIFICITY && !/\d/.test(text)) {
    signals.push({ label: "No concrete numbers", hits: [], points: NO_NUMBERS_POINTS });
  }

  const lengths = sentenceLengths(text);
  if (lengths.length >= MIN_SENTENCES_FOR_RHYTHM && coefficientOfVariation(lengths) < UNIFORM_RHYTHM_CV) {
    signals.push({ label: "Same-length sentences", hits: [], points: UNIFORM_RHYTHM_POINTS });
  }

  const score = Math.min(
    MAX_SCORE,
    signals.reduce((sum, s) => sum + s.points, 0),
  );
  const verdict = score < 20 ? "human" : score < 45 ? "mixed" : "generic";
  return { score, verdict, signals };
}
