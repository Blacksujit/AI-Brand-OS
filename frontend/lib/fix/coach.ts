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

const QUESTIONS_TEMPERATURE = 0.5;
const REWRITE_TEMPERATURE = 0.6;

export interface RewriteOutcome {
  post: string;
  /** One per requested extra channel, always within that channel's limits. */
  versions: ChannelVersion[];
  unsupported: string[];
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
function problemsIn(draft: Draft, sources: readonly string[]): RewriteProblems | null {
  const numbers = unsupportedNumbers(allText(draft), sources);
  const paragraphs = paragraphCount(draft.post);
  const short = paragraphs < FIX_LIMITS.minParagraphs;
  if (numbers.length === 0 && !short) return null;
  return short ? { numbers, paragraphs } : { numbers };
}

/** Interviews the author about vague phrases, then rewrites with only their facts. Throws LlmError or FixParseError. */
export class FixCoach {
  constructor(private readonly llm: LlmClient) {}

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
   * or the main post has too few paragraphs; numbers still unsupported after that are returned for the UI to flag.
   */
  async rewrite(post: string, answers: readonly FixAnswer[], channels: readonly ExtraChannel[] = []): Promise<RewriteOutcome> {
    const sources = [post, ...answers.map((a) => a.answer)];
    // At most two model calls (route budget 30s, 14s each): a failed first draft uses up the retry.
    let retried = false;
    let draft: Draft;
    try {
      draft = await this.draft(post, answers, NO_REWRITE_PROBLEMS, channels);
    } catch {
      retried = true;
      draft = await this.draft(post, answers, NO_REWRITE_PROBLEMS, channels);
    }
    let problems = problemsIn(draft, sources);
    if (problems && !retried) {
      draft = await this.draft(post, answers, problems, channels);
      problems = problemsIn(draft, sources);
    }
    return { post: draft.post, versions: draft.versions, unsupported: problems ? [...problems.numbers] : [] };
  }

  private async draft(
    post: string,
    answers: readonly FixAnswer[],
    problems: RewriteProblems,
    channels: readonly ExtraChannel[],
  ): Promise<Draft> {
    const raw = await this.llm.complete({
      system: FIX_REWRITE_SYSTEM_PROMPT,
      user: buildFixRewriteUserPrompt(post, answers, problems, channels),
      json: true,
      temperature: REWRITE_TEMPERATURE,
    });
    const main = parseRewrite(raw);
    return { post: main, versions: fitVersions(main, parseChannelDrafts(raw, channels), channels) };
  }
}
