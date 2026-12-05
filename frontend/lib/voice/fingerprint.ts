/**
 * Voice fingerprint: how an author writes, computed from their own posts with no model call.
 * Pure: no value imports (text measures are injected), so node:test runs it directly.
 * Spec: docs/mvp/05_V2_SPEC.md §6, §6.1.
 */

export const VOICE_LIMITS = {
  minPosts: 2,
  freePosts: 3,
  proPosts: 10,
  postMin: 40,
  postMax: 3000,
  /** Exemplars sent with one rewrite; bounds tokens per request. */
  promptExemplars: 3,
  openers: 5,
  openerWords: 3,
  signatureWords: 12,
  signatureMinPosts: 2,
  signatureMinLetters: 4,
  shortLineWords: 8,
  /** Max string length of a stat entry (opener, word, phrase) accepted from a client. */
  statEntryMax: 60,
} as const;

export interface VoiceStats {
  avgSentenceWords: number;
  sentenceCv: number;
  shortLineRatio: number;
  openers: string[];
  signatureWords: string[];
  /** The author's own cliché hits: the model must not copy them from the exemplars. */
  avoidWords: string[];
  usesEmDash: boolean;
}

export interface VoiceProfile {
  version: 1;
  createdAt: string;
  exemplars: string[];
  stats: VoiceStats;
}

/** What one rewrite request carries: a few exemplars plus the stats. */
export interface RewriteVoice {
  exemplars: string[];
  stats: VoiceStats;
}

/** Text measures the fingerprint needs; the default lives in lib/voice/metrics.ts. */
export interface VoiceMetrics {
  sentenceLengths(text: string): number[];
  variation(values: number[]): number;
  cliches(text: string): string[];
  genericScore(text: string): number;
  stopwords: ReadonlySet<string>;
}

export type VoicePostsProblem = "tooFew" | "tooMany" | "tooShort" | "tooLong";

const WORD = /[a-z][a-z'’-]*[a-z]/g;
const TRAILING_PUNCTUATION = /[^\p{L}\p{N}]+$/u;

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function nonEmpty(posts: readonly string[]): string[] {
  return posts.map((post) => post.trim()).filter(Boolean);
}

function opener(post: string): string {
  const words = post.split(/\s+/).slice(0, VOICE_LIMITS.openerWords).join(" ");
  return words.replace(TRAILING_PUNCTUATION, "");
}

function signatureWords(posts: readonly string[], metrics: VoiceMetrics, clicheWords: ReadonlySet<string>): string[] {
  const postCount = new Map<string, number>();
  const total = new Map<string, number>();
  for (const post of posts) {
    const words = (post.toLowerCase().match(WORD) ?? []).filter(
      (word) => word.length >= VOICE_LIMITS.signatureMinLetters && !metrics.stopwords.has(word) && !clicheWords.has(word),
    );
    for (const word of words) total.set(word, (total.get(word) ?? 0) + 1);
    for (const word of new Set(words)) postCount.set(word, (postCount.get(word) ?? 0) + 1);
  }
  return [...postCount.entries()]
    .filter(([, count]) => count >= VOICE_LIMITS.signatureMinPosts)
    .sort(([a, ca], [b, cb]) => cb - ca || (total.get(b) ?? 0) - (total.get(a) ?? 0) || a.localeCompare(b))
    .slice(0, VOICE_LIMITS.signatureWords)
    .map(([word]) => word);
}

/** Why these posts can't make a profile yet, or null. Blank entries are ignored. */
export function voicePostsProblem(posts: readonly string[], maxPosts: number): VoicePostsProblem | null {
  const kept = nonEmpty(posts);
  if (kept.length < VOICE_LIMITS.minPosts) return "tooFew";
  if (kept.length > maxPosts) return "tooMany";
  if (kept.some((post) => post.length < VOICE_LIMITS.postMin)) return "tooShort";
  if (kept.some((post) => post.length > VOICE_LIMITS.postMax)) return "tooLong";
  return null;
}

export function buildVoiceProfile(posts: readonly string[], createdAt: string, metrics: VoiceMetrics): VoiceProfile {
  const exemplars = nonEmpty(posts);
  const lengths = exemplars.flatMap((post) => metrics.sentenceLengths(post));
  const lines = exemplars.flatMap((post) => post.split("\n")).map((line) => line.trim()).filter(Boolean);
  const shortLines = lines.filter((line) => line.split(/\s+/).length <= VOICE_LIMITS.shortLineWords).length;
  const avoidWords = [...new Set(exemplars.flatMap((post) => metrics.cliches(post)))];
  const clicheWords = new Set(avoidWords.flatMap((phrase) => phrase.toLowerCase().match(WORD) ?? []));

  return {
    version: 1,
    createdAt,
    exemplars,
    stats: {
      avgSentenceWords: lengths.length ? round(lengths.reduce((a, b) => a + b, 0) / lengths.length, 1) : 0,
      sentenceCv: lengths.length ? round(metrics.variation(lengths), 2) : 0,
      shortLineRatio: lines.length ? round(shortLines / lines.length, 2) : 0,
      openers: [...new Set(exemplars.map(opener).filter(Boolean))].slice(0, VOICE_LIMITS.openers),
      signatureWords: signatureWords(exemplars, metrics, clicheWords),
      avoidWords,
      usesEmDash: exemplars.some((post) => post.includes("—")),
    },
  };
}

/** The `n` least generic exemplars, in their original order when scores tie. */
export function promptExemplars(profile: VoiceProfile, metrics: VoiceMetrics, n: number = VOICE_LIMITS.promptExemplars): string[] {
  return profile.exemplars
    .map((post, index) => ({ post, index, score: metrics.genericScore(post) }))
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .slice(0, n)
    .map(({ post }) => post);
}

/** The author's own generic score: the rounded mean over their exemplars; null without any. */
export function voiceBaseline(exemplars: readonly string[], metrics: VoiceMetrics): number | null {
  if (exemplars.length === 0) return null;
  const total = exemplars.reduce((sum, post) => sum + metrics.genericScore(post), 0);
  return Math.round(total / exemplars.length);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Validates stored or received JSON; anything malformed or from another version is null. */
export function parseVoiceProfile(raw: unknown): VoiceProfile | null {
  if (typeof raw !== "object" || raw === null) return null;
  const profile = raw as Partial<VoiceProfile>;
  const stats = profile.stats as Partial<VoiceStats> | undefined;
  const valid =
    profile.version === 1 &&
    typeof profile.createdAt === "string" &&
    isStringArray(profile.exemplars) &&
    typeof stats === "object" &&
    stats !== null &&
    isFiniteNumber(stats.avgSentenceWords) &&
    isFiniteNumber(stats.sentenceCv) &&
    isFiniteNumber(stats.shortLineRatio) &&
    isStringArray(stats.openers) &&
    isStringArray(stats.signatureWords) &&
    isStringArray(stats.avoidWords) &&
    typeof stats.usesEmDash === "boolean";
  if (!valid) return null;
  return {
    version: 1,
    createdAt: profile.createdAt as string,
    exemplars: profile.exemplars as string[],
    stats: {
      avgSentenceWords: stats.avgSentenceWords as number,
      sentenceCv: stats.sentenceCv as number,
      shortLineRatio: stats.shortLineRatio as number,
      openers: stats.openers as string[],
      signatureWords: stats.signatureWords as string[],
      avoidWords: stats.avoidWords as string[],
      usesEmDash: stats.usesEmDash as boolean,
    },
  };
}
