import { extractJson, FixParseError } from "@/lib/fix/core";
import { LlmError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";
import { TALK_SYSTEM_PROMPT, TALK_USER_PROMPT } from "@/lib/prompts/talk";
import { TALK_LIMITS, type TalkRecording } from "@/lib/talk/schema";

/** Gemini is briefly busy often enough that one more try is worth the wait (ADR-005). */
const BUSY_STATUSES: readonly (number | undefined)[] = [429, 503];

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function cutBetweenWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  return cut.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd();
}

/** Turns a recording into English text. Throws LlmError or FixParseError. */
export class Transcriber {
  private readonly llm: LlmClient;
  private readonly wait: (ms: number) => Promise<void>;

  constructor(llm: LlmClient, wait: (ms: number) => Promise<void> = sleep) {
    this.llm = llm;
    this.wait = wait;
  }

  /** What was said, or null when there was no clear speech. */
  async transcribe({ mimeType, bytes }: TalkRecording): Promise<string | null> {
    const raw = await this.completeWithRetry({
      system: TALK_SYSTEM_PROMPT,
      user: TALK_USER_PROMPT,
      json: true,
      temperature: 0,
      audio: { mimeType, data: Buffer.from(bytes).toString("base64") },
    });
    const { heard, english } = extractJson(raw);
    if (typeof heard !== "boolean" || typeof english !== "string") throw new FixParseError("Transcript in the wrong shape");
    return heard && english.trim() ? cutBetweenWords(english.trim(), TALK_LIMITS.textMax) : null;
  }

  private async completeWithRetry(request: CompletionRequest): Promise<string> {
    try {
      return await this.llm.complete(request);
    } catch (error: unknown) {
      if (!(error instanceof LlmError) || !BUSY_STATUSES.includes(error.status)) throw error;
    }
    await this.wait(TALK_LIMITS.retryDelayMs);
    return this.llm.complete(request);
  }
}
