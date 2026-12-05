/**
 * Per-channel text limits: how each network counts characters, and fitting text into its posts.
 * Pure, no value imports, so node:test runs it directly. Spec: docs/mvp/04_PREMIUM_SPEC.md §3 (F1, F10).
 */

export type Channel = "linkedin" | "x" | "threads";

export interface ChannelLimit {
  /** Max length of one post, in the channel's own units (see `weightedLength`). */
  maxChars: number;
  /** How many posts one version may span (an X thread). */
  maxParts: number;
}

export const CHANNEL_LIMITS: Readonly<Record<Channel, ChannelLimit>> = {
  linkedin: { maxChars: 3000, maxParts: 1 },
  x: { maxChars: 280, maxParts: 5 },
  threads: { maxChars: 500, maxParts: 1 },
};

/** A rewrite adapted to one channel. `parts` has more than one entry only for threads of posts. */
export interface ChannelVersion {
  channel: Channel;
  parts: string[];
  /** True when the text didn't fit and the end was cut. */
  truncated: boolean;
}

const URL_PATTERN = /https?:\/\/\S+/g;
/** X counts a link as 23 characters whatever its length (t.co wrapping). */
const X_URL_WEIGHT = 23;
/** Code point ranges X counts as 1; everything else (CJK, emoji) counts as 2. From twitter-text v3 config. */
const X_LIGHT_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x0000, 0x10ff],
  [0x2000, 0x200d],
  [0x2010, 0x201f],
  [0x2032, 0x2037],
];

function xCodePointWeight(codePoint: number): number {
  return X_LIGHT_RANGES.some(([lo, hi]) => codePoint >= lo && codePoint <= hi) ? 1 : 2;
}

/** Length as the channel counts it: X weights links and wide characters, the others count code points. */
export function weightedLength(text: string, channel: Channel): number {
  if (channel !== "x") return Array.from(text).length;
  const urls = text.match(URL_PATTERN) ?? [];
  const withoutUrls = text.replace(URL_PATTERN, "");
  let length = urls.length * X_URL_WEIGHT;
  for (const char of withoutUrls) length += xCodePointWeight(char.codePointAt(0) ?? 0);
  return length;
}

/** Human-readable problems with a version: empty, too many posts, or a post over the limit. Empty when it fits. */
export function validateParts(parts: readonly string[], channel: Channel): string[] {
  const { maxChars, maxParts } = CHANNEL_LIMITS[channel];
  const problems: string[] = [];
  if (parts.length === 0 || parts.every((p) => p.trim().length === 0)) problems.push("empty");
  if (parts.length > maxParts) problems.push(`${parts.length} posts, max ${maxParts}`);
  parts.forEach((part, i) => {
    const length = weightedLength(part, channel);
    if (length > maxChars) problems.push(`post ${i + 1} is ${length} characters, max ${maxChars}`);
  });
  return problems;
}

interface Unit {
  text: string;
  /** Starts a new paragraph, so it joins with a blank line rather than a space. */
  paragraph: boolean;
}

function units(text: string): Unit[] {
  const out: Unit[] = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    const sentences = paragraph
      .replace(/\s*\n\s*/g, " ")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    sentences.forEach((sentence, i) => out.push({ text: sentence, paragraph: i === 0 }));
  }
  return out;
}

/** Splits one over-long sentence at word boundaries into pieces that each fit. */
function splitLong(sentence: string, channel: Channel, max: number): string[] {
  const pieces: string[] = [];
  let current = "";
  for (const word of sentence.split(/\s+/)) {
    const candidate = current ? `${current} ${word}` : word;
    if (weightedLength(candidate, channel) <= max) {
      current = candidate;
      continue;
    }
    if (current) pieces.push(current);
    // A single word longer than the limit (a pasted token) is cut by characters.
    current = weightedLength(word, channel) <= max ? word : Array.from(word).slice(0, max).join("");
  }
  if (current) pieces.push(current);
  return pieces;
}

const ELLIPSIS = "…";

/** Ends a part with "…" to mark a cut, dropping words until it still fits. */
function markCut(part: string, channel: Channel, max: number): string {
  let words = part.split(" ");
  while (words.length > 1 && weightedLength(`${words.join(" ")}${ELLIPSIS}`, channel) > max) words = words.slice(0, -1);
  const base = words.join(" ").replace(/[\s,;:.!?]+$/, "");
  return weightedLength(`${base}${ELLIPSIS}`, channel) <= max ? `${base}${ELLIPSIS}` : base;
}

/**
 * Fits text into the channel's posts, breaking at paragraphs, then sentences, then words.
 * Text beyond `maxParts` posts is dropped and the last post ends with "…".
 */
export function packIntoParts(text: string, channel: Channel): ChannelVersion {
  const { maxChars, maxParts } = CHANNEL_LIMITS[channel];
  const trimmed = text.trim();
  if (weightedLength(trimmed, channel) <= maxChars) return { channel, parts: [trimmed], truncated: false };

  const parts: string[] = [];
  let current = "";
  const flush = (): void => {
    if (current) parts.push(current);
    current = "";
  };
  for (const unit of units(trimmed)) {
    const pieces = weightedLength(unit.text, channel) <= maxChars ? [unit.text] : splitLong(unit.text, channel, maxChars);
    pieces.forEach((piece, i) => {
      const separator = unit.paragraph && i === 0 ? "\n\n" : " ";
      const candidate = current ? `${current}${separator}${piece}` : piece;
      if (weightedLength(candidate, channel) <= maxChars) {
        current = candidate;
      } else {
        flush();
        current = piece;
      }
    });
  }
  flush();

  if (parts.length <= maxParts) return { channel, parts, truncated: false };
  const kept = parts.slice(0, maxParts);
  kept[maxParts - 1] = markCut(kept[maxParts - 1] as string, channel, maxChars);
  return { channel, parts: kept, truncated: true };
}
