import type { Wait } from "@/lib/llm/busy";
import type { LlmClient } from "@/lib/llm/types";
import type { RewriteOptions } from "@/lib/fix/coach";
import { answerAndFactSources, writeGrounded, type RewriteOutcome } from "@/lib/fix/grounded";
import type { BriefAnswer } from "@/lib/brief/schema";
import { BRIEF_QUESTIONS, BRIEF_SYSTEM_PROMPT, BRIEF_WATCHED_PHRASES, buildBriefUserPrompt } from "@/lib/prompts/brief";
import type { SourceLexicon } from "@/lib/sources/attribute";

// Lower than the rewrite: with no draft to hold on to, 0.6 added causes and scenes the answers never gave (T009).
const BRIEF_TEMPERATURE = 0.3;
const ASK_BY_ID: ReadonlyMap<string, string> = new Map(BRIEF_QUESTIONS.map((q) => [q.id, q.ask]));

/** Turns answers about the author's week into one post. Throws LlmError or FixParseError. */
export class BriefCoach {
  private readonly llm: LlmClient;
  private readonly lexicon: SourceLexicon;
  private readonly wait?: Wait;

  constructor(llm: LlmClient, lexicon: SourceLexicon, wait?: Wait) {
    this.llm = llm;
    this.lexicon = lexicon;
    this.wait = wait;
  }

  /** The post, plus versions for `channels`, checked against the answers and facts only (see writeGrounded). */
  async write(
    answers: readonly BriefAnswer[],
    { channels = [], voice, facts = [] }: RewriteOptions = {},
  ): Promise<RewriteOutcome> {
    const answered = answers
      .filter((a) => a.answer.length > 0)
      .map((a) => ({ ask: ASK_BY_ID.get(a.id) ?? "", answer: a.answer }));
    return writeGrounded({
      complete: (problems) =>
        this.llm.complete({
          system: BRIEF_SYSTEM_PROMPT,
          user: buildBriefUserPrompt(answered, problems, channels, voice?.voice, facts),
          json: true,
          temperature: BRIEF_TEMPERATURE,
        }),
      sources: answerAndFactSources(answers, facts),
      lexicon: this.lexicon,
      wait: this.wait,
      channels,
      voice,
      watched: BRIEF_WATCHED_PHRASES,
    });
  }
}
