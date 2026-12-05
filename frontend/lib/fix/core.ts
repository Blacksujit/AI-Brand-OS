/**
 * Pure "Fix it" logic: parse model output, build fallback questions, and check that a rewrite invents no numbers.
 * No value imports (copy is injected) so node:test can run it directly. Spec: docs/mvp/03_FIX_IT_SPEC.md §3.
 */
import type { GenericnessReport } from "@/lib/voice/genericness";
import type { FixQuestion } from "@/lib/fix/schema";
import type { Channel } from "@/lib/channels/limits";

export const FIX_LIMITS = { questions: 3, minQuestions: 2, ask: 140, quote: 80, post: 3000, minParagraphs: 3 } as const;

export class FixParseError extends Error {}

export interface FallbackQuestionCopy {
  /** Asked about a stock phrase the detector found. */
  cliche: string;
  /** Asked when the post contains no numbers at all. */
  numbers: string;
  /** Generic prompts used to reach the minimum question count. */
  generic: readonly string[];
}

const CLICHE_LABEL = "Stock AI phrases";
const NO_NUMBERS_LABEL = "No concrete numbers";

function clip(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

function extractJson(raw: string): Record<string, unknown> {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) throw new FixParseError("No JSON object in model output");
  try {
    const parsed: unknown = JSON.parse(raw.slice(start, end + 1));
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new FixParseError("Model output was not valid JSON");
}

/** The phrase exactly as written in the post (original casing), or null when it does not occur. */
function findInPost(post: string, phrase: string): string | null {
  const needle = phrase.trim();
  if (!needle) return null;
  const index = post.toLowerCase().indexOf(needle.toLowerCase());
  return index === -1 ? null : post.slice(index, index + needle.length);
}

function sentences(post: string): string[] {
  return post
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A short exact excerpt of a sentence, cut at a word boundary so it can still be found in the post. */
function excerpt(sentence: string): string {
  if (sentence.length <= FIX_LIMITS.quote) return sentence;
  const cut = sentence.slice(0, FIX_LIMITS.quote);
  const lastSpace = cut.lastIndexOf(" ");
  return lastSpace > 20 ? cut.slice(0, lastSpace) : cut;
}

function numbered(items: Omit<FixQuestion, "id">[]): FixQuestion[] {
  return items.slice(0, FIX_LIMITS.questions).map((item, i) => ({ id: `q${i + 1}`, ...item }));
}

/** Questions from model JSON `{"questions":[{"quote","ask"}]}`. Drops any whose quote is not in the post. */
export function parseQuestions(raw: string, post: string): FixQuestion[] {
  const { questions } = extractJson(raw);
  if (!Array.isArray(questions)) throw new FixParseError("Missing questions");
  const kept: Omit<FixQuestion, "id">[] = [];
  for (const item of questions) {
    const { quote, ask } = (item ?? {}) as Record<string, unknown>;
    if (typeof quote !== "string" || typeof ask !== "string" || !ask.trim()) continue;
    const found = findInPost(post, quote);
    if (found && !kept.some((q) => q.quote.toLowerCase() === found.toLowerCase())) {
      kept.push({ quote: clip(found, FIX_LIMITS.quote), ask: clip(ask, FIX_LIMITS.ask) });
    }
  }
  if (kept.length === 0) throw new FixParseError("No usable questions");
  return numbered(kept);
}

/** Deterministic questions from detector signals. Always returns 2–3 questions anchored to text in the post. */
export function fallbackQuestions(post: string, report: GenericnessReport, copy: FallbackQuestionCopy): FixQuestion[] {
  const items: Omit<FixQuestion, "id">[] = [];
  const add = (quote: string | null, ask: string): void => {
    if (quote && !items.some((q) => q.quote.toLowerCase() === quote.toLowerCase())) items.push({ quote, ask });
  };

  const cliches = report.signals.find((s) => s.label === CLICHE_LABEL)?.hits ?? [];
  // One cliche question only: the same ask twice reads like a bug.
  const firstCliche = cliches.map((hit) => findInPost(post, hit)).find((quote) => quote !== null) ?? null;
  add(firstCliche, copy.cliche);

  const parts = sentences(post);
  const first = parts[0] ? excerpt(parts[0]) : null;
  const last = parts.length > 1 && parts[parts.length - 1] ? excerpt(parts[parts.length - 1] as string) : null;
  if (report.signals.some((s) => s.label === NO_NUMBERS_LABEL)) add(parts[1] ? excerpt(parts[1]) : first, copy.numbers);

  const anchors = [first, last, ...parts.slice(1, -1).map(excerpt)];
  let g = 0;
  for (const anchor of anchors) {
    if (items.length >= FIX_LIMITS.minQuestions || g >= copy.generic.length) break;
    const before = items.length;
    add(anchor, copy.generic[g] as string);
    if (items.length > before) g += 1;
  }
  return numbered(items);
}

/** The rewritten post from model JSON `{"post":"..."}`. */
export function parseRewrite(raw: string): string {
  const { post } = extractJson(raw);
  if (typeof post !== "string" || !post.trim()) throw new FixParseError("Missing post");
  const trimmed = post.trim();
  return trimmed.length <= FIX_LIMITS.post ? trimmed : trimmed.slice(0, FIX_LIMITS.post).trimEnd();
}

/**
 * Per-channel drafts from the same JSON, e.g. `{"post":"...","x":["...","..."],"threads":"..."}`.
 * A string becomes a one-post array; blank posts are dropped; a missing or empty channel is left out
 * so the caller can fall back to fitting the main post.
 */
export function parseChannelDrafts(raw: string, channels: readonly Channel[]): Partial<Record<Channel, string[]>> {
  const json = extractJson(raw);
  const drafts: Partial<Record<Channel, string[]>> = {};
  for (const channel of channels) {
    const value = json[channel];
    const list = typeof value === "string" ? [value] : Array.isArray(value) ? value : [];
    const parts = list.filter((p): p is string => typeof p === "string").map((p) => p.trim()).filter((p) => p.length > 0);
    if (parts.length > 0) drafts[channel] = parts;
  }
  return drafts;
}

/** Paragraphs are blocks separated by one or more blank lines; whitespace-only blocks don't count. */
export function paragraphCount(text: string): number {
  return text.split(/\n[ \t]*\n/).filter((block) => block.trim().length > 0).length;
}

const NUMBER = /\d[\d,]*(?:\.\d+)?%?/g;
const LIST_MARKER = /^(\s*)\d+[.)]\s/gm;

function numberKey(token: string): string {
  return token.replace(/[,%]/g, "").replace(/\.0+$/, "");
}

function numbersIn(text: string): string[] {
  return text.replace(LIST_MARKER, "$1").match(NUMBER) ?? [];
}

/**
 * Numbers in the rewrite that appear in none of the sources (the original post and the user's answers).
 * Thousands separators and a trailing % are ignored when comparing. Returned as written in the rewrite, deduped.
 */
export function unsupportedNumbers(rewrite: string, sources: readonly string[]): string[] {
  const known = new Set(sources.flatMap(numbersIn).map(numberKey));
  const flagged: string[] = [];
  for (const token of numbersIn(rewrite)) {
    if (!known.has(numberKey(token)) && !flagged.includes(token)) flagged.push(token);
  }
  return flagged;
}
