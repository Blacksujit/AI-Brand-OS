import type { LlmClient } from "@/lib/llm/types";
import {
  buildFixQuestionsUserPrompt,
  buildFixRewriteUserPrompt,
  FIX_QUESTIONS_SYSTEM_PROMPT,
  FIX_REWRITE_SYSTEM_PROMPT,
} from "@/lib/prompts/fix";
import { parseQuestions, parseRewrite, unsupportedNumbers } from "@/lib/fix/core";
import type { FixAnswer, FixQuestion } from "@/lib/fix/schema";
import type { GenericnessReport } from "@/lib/voice/genericness";

const QUESTIONS_TEMPERATURE = 0.5;
const REWRITE_TEMPERATURE = 0.6;

export interface RewriteOutcome {
  post: string;
  unsupported: string[];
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

  /** One retry when the draft uses numbers the author never gave; any left are returned for the UI to flag. */
  async rewrite(post: string, answers: readonly FixAnswer[]): Promise<RewriteOutcome> {
    const sources = [post, ...answers.map((a) => a.answer)];
    // At most two model calls (route budget 30s, 12s each): a failed first draft uses up the retry.
    let retried = false;
    let draft: string;
    try {
      draft = await this.draft(post, answers, []);
    } catch {
      retried = true;
      draft = await this.draft(post, answers, []);
    }
    let unsupported = unsupportedNumbers(draft, sources);
    if (unsupported.length > 0 && !retried) {
      draft = await this.draft(post, answers, unsupported);
      unsupported = unsupportedNumbers(draft, sources);
    }
    return { post: draft, unsupported };
  }

  private async draft(post: string, answers: readonly FixAnswer[], violations: readonly string[]): Promise<string> {
    const raw = await this.llm.complete({
      system: FIX_REWRITE_SYSTEM_PROMPT,
      user: buildFixRewriteUserPrompt(post, answers, violations),
      json: true,
      temperature: REWRITE_TEMPERATURE,
    });
    return parseRewrite(raw);
  }
}
