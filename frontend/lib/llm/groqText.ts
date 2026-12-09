import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
/** Groq's per-minute limits clear within this; a longer `retry-after` means a daily one. */
const LONGEST_MINUTE_LIMIT_S = 60;

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
}

export interface GroqTextOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

/**
 * Groq chat completions over REST; no SDK dependency. Server-only: holds the API key.
 * Errors never quote a reply: Groq's can contain the author's text.
 */
export class GroqTextClient implements LlmClient {
  private readonly options: GroqTextOptions;

  constructor(options: GroqTextOptions) {
    this.options = options;
  }

  async complete(request: CompletionRequest): Promise<string> {
    const { apiKey, model, timeoutMs } = this.options;
    let reply: ChatResponse | null;
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(Math.min(timeoutMs, request.timeoutMs ?? timeoutMs)),
        body: JSON.stringify({
          model,
          temperature: request.temperature ?? 0.8,
          ...(request.json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: request.system },
            { role: "user", content: request.user },
          ],
        }),
      });
      if (response.status === 429 && Number(response.headers.get("retry-after")) > LONGEST_MINUTE_LIMIT_S) {
        throw new DailyLimitError("Groq's daily limit is used up");
      }
      if (!response.ok) throw new LlmError(`Groq returned ${response.status}`, response.status);
      reply = (await response.json()) as ChatResponse | null;
    } catch (error: unknown) {
      if (error instanceof LlmError) throw error;
      if (error instanceof SyntaxError) throw new LlmError("Groq's reply was unreadable");
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new LlmError(timedOut ? "Groq took too long" : "Groq could not be reached", undefined, timedOut);
    }
    const text = reply?.choices?.[0]?.message?.content;
    if (!text) throw new LlmError("Groq returned no text");
    return text;
  }
}
