/**
 * Writes a post that stays on the author's own words, whatever prompt asked for it: draft, check numbers, names,
 * paragraphs and voice, retry once, then trace every sentence. Shared by FixCoach and BriefCoach (spec 004 ADR-001).
 */
import { FIX_LIMITS, paragraphCount, parseChannelDrafts, parseRewrite, unsupportedNumbers } from "@/lib/fix/core";
import { packIntoParts, validateParts, type ChannelVersion } from "@/lib/channels/limits";
import { busyWaitMs, sleep, type Wait } from "@/lib/llm/busy";
import { DailyLimitError } from "@/lib/llm/types";
import type { ExtraChannel } from "@/lib/prompts/channels";
import { NO_REWRITE_PROBLEMS, type RewriteProblems } from "@/lib/prompts/fix";
import type { RewriteVoice } from "@/lib/voice/fingerprint";
import type { RewriteFact } from "@/lib/vault/vault";
import {
  attributeSentences,
  type SentenceAttribution,
  type SourceLexicon,
  type SourceText,
} from "@/lib/sources/attribute";
import { namesToConfirm, unsupportedNames } from "@/lib/sources/names";

/** Points a voiced draft may score above the author's baseline before it is retried: one signal (spec 05 §6.1). */
export const VOICE_BASELINE_SLACK = 10;

/** The author's voice for one rewrite, with their baseline generic score. */
export interface VoiceCheck {
  voice: RewriteVoice;
  baseline: number;
  /** Generic score of a text, same scale as the baseline. */
  score: (text: string) => number;
}

export interface RewriteOutcome {
  post: string;
  /** One per requested extra channel, always within that channel's limits. */
  versions: ChannelVersion[];
  unsupported: string[];
  /** Where each sentence of the main post came from (spec 003). */
  sentences: SentenceAttribution[];
  /** Every name in the main post but places, sourced or not, first appearance first (spec 003 FR-007). */
  names: string[];
}

export interface GroundedRequest {
  /** Raw model output for one attempt; `problems` says what was wrong with the last draft. */
  complete: (problems: RewriteProblems) => Promise<string>;
  /** The author's own words: the only place numbers and names may come from. */
  sources: readonly SourceText[];
  lexicon: SourceLexicon;
  channels: readonly ExtraChannel[];
  voice?: VoiceCheck;
  /** Lower-case phrases that cause the retry when no source uses them. A nudge only: they are never flagged. */
  watched?: readonly string[];
  /** Fewest paragraphs the main post may have before it is retried. */
  minParagraphs?: number;
  /** Pause before retrying a busy model; replaced in tests. */
  wait?: Wait;
}

interface Draft {
  post: string;
  versions: ChannelVersion[];
}

/** Each non-empty answer at its request index, then each fact at its index (spec 003 FR-004: never voice examples). */
export function answerAndFactSources(
  answers: readonly { answer: string }[],
  facts: readonly RewriteFact[],
): SourceText[] {
  return [
    ...answers.flatMap((a, index): SourceText[] => (a.answer.trim() ? [{ ref: { kind: "answer", index }, text: a.answer }] : [])),
    ...facts.map((f, index): SourceText => ({ ref: { kind: "fact", index }, text: f.text })),
  ];
}

/** Model drafts that break a channel's limits (or are missing) are refit from their own text, or from the main post. */
function fitVersions(post: string, drafts: Partial<Record<ExtraChannel, string[]>>, channels: readonly ExtraChannel[]): ChannelVersion[] {
  return channels.map((channel) => {
    const parts = drafts[channel];
    if (parts && validateParts(parts, channel).length === 0) return { channel, parts, truncated: false };
    return packIntoParts(parts ? parts.join("\n\n") : post, channel);
  });
}

function allText(draft: Draft): string {
  return [draft.post, ...draft.versions.flatMap((v) => v.parts)].join("\n\n");
}

/** Lower case, straight apostrophes, punctuation as spaces, so phrases match as whole words. */
function flatWords(text: string): string {
  return ` ${text.toLowerCase().replace(/’/g, "'").split(/[^\p{L}\p{M}\p{N}']+/u).join(" ")} `;
}

function addedPhrases(text: string, sources: readonly string[], watched: readonly string[]): string[] {
  const written = flatWords(text);
  const given = sources.map(flatWords);
  return watched.filter((phrase) => written.includes(` ${phrase} `) && !given.some((source) => source.includes(` ${phrase} `)));
}

/** What a retry should fix, or null when the draft is acceptable. */
function problemsIn(
  draft: Draft,
  sources: readonly string[],
  { lexicon, voice, watched = [], minParagraphs = FIX_LIMITS.minParagraphs }: Pick<GroundedRequest, "lexicon" | "voice" | "watched" | "minParagraphs">,
): RewriteProblems | null {
  const text = allText(draft);
  const numbers = unsupportedNumbers(text, sources);
  const names = unsupportedNames(text, sources, lexicon);
  const added = addedPhrases(text, sources, watched);
  const count = paragraphCount(draft.post);
  const short = count < minParagraphs;
  const after = voice ? voice.score(draft.post) : 0;
  const tooGeneric = voice !== undefined && after > voice.baseline + VOICE_BASELINE_SLACK;
  if (numbers.length === 0 && names.length === 0 && added.length === 0 && !short && !tooGeneric) return null;
  return {
    numbers,
    names,
    ...(short ? { paragraphs: { count, min: minParagraphs } } : {}),
    ...(added.length > 0 ? { added } : {}),
    ...(tooGeneric && voice ? { voice: { after, baseline: voice.baseline } } : {}),
  };
}

/** True when the draft is usable and only the `watched` nudge asked for another: it is kept if the next is no better. */
function isOnlyWording({ numbers, names, paragraphs, voice }: RewriteProblems): boolean {
  return numbers.length === 0 && names.length === 0 && paragraphs === undefined && voice === undefined;
}

/**
 * The post, plus versions for `channels`. One retry when any version uses numbers or names found in no source,
 * or wording from `watched` the author never used, or the main post has too few paragraphs, or (with a voice) it
 * reads more generic than the author's own posts.
 * Numbers, then names, still unsupported after that are returned for the UI to flag.
 * Each sentence of the final main post is attributed to the author's words it came from.
 */
export async function writeGrounded(request: GroundedRequest): Promise<RewriteOutcome> {
  const { complete, sources, lexicon, channels, wait = sleep } = request;
  const texts = sources.map((s) => s.text);
  const attempt = async (problems: RewriteProblems): Promise<Draft> => {
    const raw = await complete(problems);
    const post = parseRewrite(raw);
    return { post, versions: fitVersions(post, parseChannelDrafts(raw, channels), channels) };
  };

  // At most two model calls (route budget 30s, 13s each): a failed first draft uses up the retry.
  let retried = false;
  let draft: Draft;
  try {
    draft = await attempt(NO_REWRITE_PROBLEMS);
  } catch (error: unknown) {
    if (error instanceof DailyLimitError) throw error;
    retried = true;
    const pause = busyWaitMs(error);
    if (pause > 0) await wait(pause);
    draft = await attempt(NO_REWRITE_PROBLEMS);
  }
  let problems = problemsIn(draft, texts, request);
  if (problems && !retried) {
    const onlyWording = isOnlyWording(problems);
    try {
      const second = await attempt(problems);
      const left = problemsIn(second, texts, request);
      if (!onlyWording || left === null || isOnlyWording(left)) [draft, problems] = [second, left];
    } catch (error: unknown) {
      if (!onlyWording) throw error;
    }
  }
  return {
    post: draft.post,
    versions: draft.versions,
    unsupported: problems ? [...new Set([...problems.numbers, ...problems.names])] : [],
    sentences: attributeSentences(draft.post, sources, lexicon),
    names: namesToConfirm(draft.post, lexicon),
  };
}
