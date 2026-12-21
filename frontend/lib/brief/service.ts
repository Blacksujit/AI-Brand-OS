/**
 * Decides whether a brief is written and what it costs (spec 004 FR-004..006, contracts/api.md "Server order").
 * Quota, model and lexicon are passed in, so every refusal is testable without a server.
 */
import { isBusy, type Wait } from "@/lib/llm/busy";
import { DailyLimitError, type LlmClient } from "@/lib/llm/types";
import { BriefCoach } from "@/lib/brief/coach";
import { BRIEF_MESSAGES } from "@/lib/brief/copy";
import { wordsMissing } from "@/lib/brief/questions";
import type { BriefErrorResponse, BriefRequest, BriefResponse } from "@/lib/brief/schema";
import { voiceCheckFor } from "@/lib/fix/voiceCheck";
import { classifyPost } from "@/lib/gate/classify";
import { DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS } from "@/lib/gate/defaults";
import { briefPromptVersion } from "@/lib/prompts/brief";
import { PRO_CHANNELS } from "@/lib/prompts/channels";
import { slopReport } from "@/lib/roast/score";
import type { SourceLexicon } from "@/lib/sources/attribute";
import type { CodeStatus, QuotaGuard } from "@/lib/studio/quota";

export interface BriefDeps {
  quota: QuotaGuard;
  /** Null when no model is configured. */
  llm: LlmClient | null;
  lexicon: SourceLexicon;
  /** Told why the model or the code check failed; never given the author's text. */
  onModelError?: (reason: string) => void;
  /** Pause before retrying a busy model; replaced in tests. */
  wait?: Wait;
}

export interface BriefResult {
  status: number;
  body: BriefResponse | BriefErrorResponse;
}

function refuse(status: number, error: BriefErrorResponse["error"], message: string): BriefResult {
  return { status, body: { error, message } };
}

export class BriefService {
  private readonly deps: BriefDeps;

  constructor(deps: BriefDeps) {
    this.deps = deps;
  }

  /** One post for one fix, given back when no post comes out. */
  async run({ answers, accessCode, voice, facts = [] }: BriefRequest, ip: string, now: Date = new Date()): Promise<BriefResult> {
    const { quota, llm, lexicon, onModelError, wait } = this.deps;

    // Pro first: without a valid code nothing else is looked at.
    if (!accessCode) return refuse(402, "pro", BRIEF_MESSAGES.needsPro);
    let codeStatus: CodeStatus;
    try {
      codeStatus = await quota.checkCode(accessCode, now);
    } catch (error: unknown) {
      onModelError?.(`code check: ${error instanceof Error ? error.message : "unknown"}`);
      return refuse(503, "unavailable", BRIEF_MESSAGES.codeCheck);
    }
    if (codeStatus === "unknown") return refuse(402, "pro", BRIEF_MESSAGES.unknownCode);
    if (codeStatus === "expired") return refuse(402, "pro", BRIEF_MESSAGES.expiredCode);

    const given = answers.map((a) => a.answer).filter((answer) => answer.length > 0);
    if (wordsMissing(given) > 0) return refuse(422, "answers", BRIEF_MESSAGES.thin);
    const verdict = classifyPost(given.join("\n"), DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS);
    if (verdict.kind === "refused") {
      return refuse(422, "answers", verdict.reason === "abuse" ? BRIEF_MESSAGES.abuse : BRIEF_MESSAGES.junk);
    }

    const fix = await quota.reserve(ip, accessCode, now);
    if (!fix.allowed) return refuse(402, "quota", BRIEF_MESSAGES.usedUp);
    if (!llm) {
      await fix.release();
      return refuse(503, "unavailable", BRIEF_MESSAGES.offline);
    }

    const voiceCheck = voiceCheckFor(voice);
    try {
      const outcome = await new BriefCoach(llm, lexicon, wait).write(answers, { channels: PRO_CHANNELS, voice: voiceCheck, facts });
      const after = verdict.kind === "post" ? slopReport(outcome.post).score : null;
      return {
        status: 200,
        body: {
          ...outcome,
          before: null,
          after,
          remaining: fix.remaining,
          locked: [],
          voiced: voiceCheck !== undefined,
          baseline: voiceCheck?.baseline ?? null,
          promptVersion: briefPromptVersion({ voiced: voiceCheck !== undefined, withFacts: facts.length > 0 }),
        },
      };
    } catch (error: unknown) {
      await fix.release();
      onModelError?.(error instanceof Error ? error.message : "unknown");
      if (error instanceof DailyLimitError) return refuse(503, "unavailable", BRIEF_MESSAGES.dailyLimit);
      return refuse(503, "unavailable", isBusy(error) ? BRIEF_MESSAGES.busy : BRIEF_MESSAGES.failed);
    }
  }
}
