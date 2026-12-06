import type { LlmClient } from "@/lib/llm/types";
import {
  buildFixQuestionsUserPrompt,
  buildFixRewriteUserPrompt,
  FIX_QUESTIONS_SYSTEM_PROMPT,
  FIX_REWRITE_SYSTEM_PROMPT,
  NO_REWRITE_PROBLEMS,
  type RewriteProblems,
} from "@/lib/prompts/fix";
import {
  FIX_LIMITS,
  paragraphCount,
  parseChannelDrafts,
  parseQuestions,
  parseRewrite,
  unsupportedNumbers,
} from "@/lib/fix/core";
import { packIntoParts, validateParts, type ChannelVersion } from "@/lib/channels/limits";
import type { ExtraChannel } from "@/lib/prompts/channels";
import type { FixAnswer, FixQuestion } from "@/lib/fix/schema";
import type { GenericnessReport } from "@/lib/voice/genericness";
import type { RewriteVoice } from "@/lib/voice/fingerprint";
import type { RewriteFact } from "@/lib/vault/vault";

const QUESTIONS_TEMPERATURE = 0.5;
const REWRITE_TEMPERATURE = 0.6;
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
}

/** What a rewrite may draw on besides the post and answers (plan ADR-005). */
export interface RewriteOptions {
  /** Extra channels to write versions for. */
  channels?: readonly ExtraChannel[];
  voice?: VoiceCheck;
  /** Saved facts from earlier posts; their numbers count as the author's. */
  facts?: readonly RewriteFact[];
}

interface Draft {
  post: string;
  versions: ChannelVersion[];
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

/** What a retry should fix, or null when the draft is acceptable. */
function problemsIn(draft: Draft, sources: readonly string[], voice?: VoiceCheck): RewriteProblems | null {
  const numbers = unsupportedNumbers(allText(draft), sources);
  const paragraphs = paragraphCount(draft.post);
  const short = paragraphs < FIX_LIMITS.minParagraphs;
  const after = voice ? voice.score(draft.post) : 0;
  const tooGeneric = voice !== undefined && after > voice.baseline + VOICE_BASELINE_SLACK;
  if (numbers.length === 0 && !short && !tooGeneric) return null;
  return {
    numbers,
    ...(short ? { paragraphs } : {}),
    ...(tooGeneric && voice ? { voice: { after, baseline: voice.baseline } } : {}),
  };
}

/** Interviews the author about vague phrases, then rewrites with only their facts. Throws LlmError or FixParseError. */
export class FixCoach {
  private readonly llm: LlmClient;

  constructor(llm: LlmClient) {
    this.llm = llm;
  }

  async questions(post: string, report: GenericnessReport): Promise<FixQuestion[]> {
    const signals = report.signals.map((s) => (s.hits.length ? `${s.label} (${s.hits.join(", ")})` : s.label));
    const raw = await this.llm.complete({
      system: FIX_QUESTIONS_SYSTEM_PROMPT,
      user: buildFixQuestionsUserPrompt(post, signals),
      json: true,
      temperature: QUESTIONS_TEMPERATURE,
    });
    return parseQuestions(raw, post);
  }

  /**
   * The rewrite, plus versions for `channels`. One retry when any version uses numbers the author never gave,
   * or the main post has too few paragraphs, or (with a voice) it reads more generic than the author's own posts.
   * Numbers still unsupported after that are returned for the UI to flag. Numbers from saved facts are supported.
   */
  async rewrite(
    post: string,
    answers: readonly FixAnswer[],
    { channels = [], voice, facts = [] }: RewriteOptions = {},
  ): Promise<RewriteOutcome> {
    const sources = [post, ...answers.map((a) => a.answer), ...facts.map((f) => f.text)];
    // At most two model calls (route budget 30s, 14s each): a failed first draft uses up the retry.
    let retried = false;
    let draft: Draft;
    try {
      draft = await this.draft(post, answers, NO_REWRITE_PROBLEMS, channels, voice?.voice, facts);
    } catch {
      retried = true;
      draft = await this.draft(post, answers, NO_REWRITE_PROBLEMS, channels, voice?.voice, facts);
    }
    let problems = problemsIn(draft, sources, voice);
    if (problems && !retried) {
      draft = await this.draft(post, answers, problems, channels, voice?.voice, facts);
      problems = problemsIn(draft, sources, voice);
    }
    return { post: draft.post, versions: draft.versions, unsupported: problems ? [...problems.numbers] : [] };
  }

  private async draft(
    post: string,
    answers: readonly FixAnswer[],
    problems: RewriteProblems,
    channels: readonly ExtraChannel[],
    voice: RewriteVoice | undefined,
    facts: readonly RewriteFact[],
  ): Promise<Draft> {
    const raw = await this.llm.complete({
      system: FIX_REWRITE_SYSTEM_PROMPT,
      user: buildFixRewriteUserPrompt(post, answers, problems, channels, voice, facts),
      json: true,
      temperature: REWRITE_TEMPERATURE,
    });
    const main = parseRewrite(raw);
    return { post: main, versions: fitVersions(main, parseChannelDrafts(raw, channels), channels) };
  }
}
