import type { LlmClient } from "@/lib/llm/types";
import { buildRoastUserPrompt, ROAST_SYSTEM_PROMPT } from "@/lib/prompts/roast";
import { parseRoast } from "@/lib/roast/core";
import type { Roast } from "@/lib/roast/schema";
import type { GenericnessReport } from "@/lib/voice/genericness";

const ROAST_TEMPERATURE = 0.9;

/** Asks the model for a roast of one post. Throws LlmError or RoastParseError; the caller falls back. */
export class Roaster {
  constructor(private readonly llm: LlmClient) {}

  async roast(post: string, report: GenericnessReport): Promise<Roast> {
    const signals = report.signals.map((s) => (s.hits.length ? `${s.label} (${s.hits.join(", ")})` : s.label));
    const raw = await this.llm.complete({
      system: ROAST_SYSTEM_PROMPT,
      user: buildRoastUserPrompt(post, signals),
      json: true,
      temperature: ROAST_TEMPERATURE,
    });
    return parseRoast(raw);
  }
}
