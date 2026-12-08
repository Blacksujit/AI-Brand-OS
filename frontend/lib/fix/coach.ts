import { retryWhenBusy, type Wait } from "@/lib/llm/busy";
import type { CompletionRequest, LlmClient } from "@/lib/llm/types";
import {
  buildFixQuestionsUserPrompt,
  buildFixRewriteUserPrompt,
  FIX_QUESTIONS_SYSTEM_PROMPT,
  FIX_REWRITE_SYSTEM_PROMPT,
  REWRITE_MIN_PARAGRAPHS,
} from "@/lib/prompts/fix";
import { parseQuestions } from "@/lib/fix/core";
import { answerAndFactSources, writeGrounded, type RewriteOutcome, type VoiceCheck } from "@/lib/fix/grounded";
import type { ExtraChannel } from "@/lib/prompts/channels";
import type { FixAnswer, FixQuestion } from "@/lib/fix/schema";
import type { GenericnessReport } from "@/lib/voice/genericness";
import type { RewriteFact } from "@/lib/vault/vault";
import type { SourceLexicon } from "@/lib/sources/attribute";

const QUESTIONS_TEMPERATURE = 0.5;
const REWRITE_TEMPERATURE = 0.6;

/** What a rewrite may draw on besides the post and answers (plan ADR-005). */
export interface RewriteOptions {
  /** Extra channels to write versions for. */
  channels?: readonly ExtraChannel[];
  voice?: VoiceCheck;
  /** Saved facts from earlier posts; their numbers count as the author's. */
  facts?: readonly RewriteFact[];
}

/** Interviews the author about vague phrases, then rewrites with only their facts. Throws LlmError or FixParseError. */
export class FixCoach {
  private readonly llm: LlmClient;
  private readonly lexicon: SourceLexicon;
  private readonly wait?: Wait;

  constructor(llm: LlmClient, lexicon: SourceLexicon, wait?: Wait) {
    this.llm = llm;
    this.lexicon = lexicon;
    this.wait = wait;
  }

  async questions(post: string, report: GenericnessReport): Promise<FixQuestion[]> {
    const signals = report.signals.map((s) => (s.hits.length ? `${s.label} (${s.hits.join(", ")})` : s.label));
    const request: CompletionRequest = {
      system: FIX_QUESTIONS_SYSTEM_PROMPT,
      user: buildFixQuestionsUserPrompt(post, signals),
      json: true,
      temperature: QUESTIONS_TEMPERATURE,
    };
    const raw = await retryWhenBusy(() => this.llm.complete(request), this.wait);
    return parseQuestions(raw, post);
  }

  /** The rewrite, plus versions for `channels`, checked against the post, the answers and the facts (see writeGrounded). */
  async rewrite(
    post: string,
    answers: readonly FixAnswer[],
    { channels = [], voice, facts = [] }: RewriteOptions = {},
  ): Promise<RewriteOutcome> {
    return writeGrounded({
      complete: (problems) =>
        this.llm.complete({
          system: FIX_REWRITE_SYSTEM_PROMPT,
          user: buildFixRewriteUserPrompt(post, answers, problems, channels, voice?.voice, facts),
          json: true,
          temperature: REWRITE_TEMPERATURE,
        }),
      sources: [{ ref: { kind: "post" }, text: post }, ...answerAndFactSources(answers, facts)],
      lexicon: this.lexicon,
      minParagraphs: REWRITE_MIN_PARAGRAPHS,
      wait: this.wait,
      channels,
      voice,
    });
  }
}
