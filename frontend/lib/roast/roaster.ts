import { retryWhenBusy, type Wait } from "@/lib/llm/busy";
import type { CompletionRequest, LlmClient } from "@/lib/llm/types";
import { buildRoastUserPrompt, ROAST_SYSTEM_PROMPT } from "@/lib/prompts/roast";
import { parseRoast } from "@/lib/roast/core";
import { withFaithfulSummary } from "@/lib/roast/factGuard";
import type { Roast } from "@/lib/roast/schema";
import type { GenericnessReport } from "@/lib/voice/genericness";

const ROAST_TEMPERATURE = 0.9;

/** Asks the model for a roast of one post. Throws LlmError or RoastParseError; the caller falls back. */
export class Roaster {
  private readonly llm: LlmClient;
  private readonly wait?: Wait;

  constructor(llm: LlmClient, wait?: Wait) {
    this.llm = llm;
    this.wait = wait;
  }

  async roast(post: string, report: GenericnessReport): Promise<Roast> {
    const signals = report.signals.map((s) => (s.hits.length ? `${s.label} (${s.hits.join(", ")})` : s.label));
    const request: CompletionRequest = {
      system: ROAST_SYSTEM_PROMPT,
      user: buildRoastUserPrompt(post, signals),
      json: true,
      temperature: ROAST_TEMPERATURE,
    };
    const raw = await retryWhenBusy(() => this.llm.complete(request), this.wait);
    return withFaithfulSummary(parseRoast(raw), post);
  }
}
