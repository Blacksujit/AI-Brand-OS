import { LlmError, type CompletionRequest, type LlmClient } from "@/lib/llm/types";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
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
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: "user", parts: [...(request.audio ? [{ inlineData: request.audio }] : []), { text: request.user }] }],
        generationConfig: {
          temperature: request.temperature ?? 0.8,
          ...(request.json ? { responseMimeType: "application/json" } : {}),
        },
      }),
    }).catch((error: unknown) => {
      if (!(error instanceof Error)) throw new LlmError("Network error");
      throw new LlmError(error.message, undefined, error.name === "TimeoutError");
    });

    if (!response.ok) {
      throw new LlmError(`Gemini returned ${response.status}`, response.status);
    }
    const data = (await response.json()) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) throw new LlmError("Gemini returned no text");
    return text;
  }
}
