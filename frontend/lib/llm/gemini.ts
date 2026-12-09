import { DailyLimitError, LlmError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

/** A 429 names the limit that was hit, for example GenerateRequestsPerDayPerProjectPerModel-FreeTier. */
const DAILY_QUOTA = /"quotaId"\s*:\s*"[^"]*PerDay/;

async function isDailyLimit(response: Response): Promise<boolean> {
  return response.status === 429 && DAILY_QUOTA.test(await response.text().catch(() => ""));
}

export interface GeminiOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

/** Gemini generateContent over REST; no SDK dependency. Server-only: holds the API key. */
export class GeminiClient implements LlmClient {
  private readonly options: GeminiOptions;

  constructor(options: GeminiOptions) {
    this.options = options;
  }

  async complete(request: CompletionRequest): Promise<string> {
    const { apiKey, model, timeoutMs } = this.options;
    const response = await fetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(Math.min(timeoutMs, request.timeoutMs ?? timeoutMs)),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: "user", parts: [{ text: request.user }] }],
        generationConfig: {
          temperature: request.temperature ?? 0.8,
          ...(request.json ? { responseMimeType: "application/json" } : {}),
        },
      }),
    }).catch((error: unknown) => {
      throw new LlmError(
        error instanceof Error ? error.message : "Network error",
        undefined,
        error instanceof Error && error.name === "TimeoutError",
      );
    });

    if (await isDailyLimit(response)) throw new DailyLimitError("Gemini's daily limit is used up");
    if (!response.ok) {
      throw new LlmError(`Gemini returned ${response.status}`, response.status);
    }
    const data = (await response.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) throw new LlmError("Gemini returned no text");
    return text;
  }
}
