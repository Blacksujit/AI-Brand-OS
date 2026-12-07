import { LlmError, type CompletionRequest } from "@/lib/llm/types";

const ENDPOINT = "https://api.groq.com/openai/v1";
const SPEECH_MODEL = "whisper-large-v3";
/** The smaller gpt-oss-20b left fillers and Hindi words in (T020). */
const TEXT_MODEL = "openai/gpt-oss-120b";

export interface SpeechSegment {
  /** 0 to 1: how likely Whisper finds it that nobody spoke. Not reliable alone. */
  noSpeech: number;
  /** How sure Whisper is of the words; 0 is certain, below -1 is a guess. */
  logprob: number;
}

export interface SpeechText {
  text: string;
  /** Whisper's English name for the language, such as "Hindi". */
  language: string;
  segments: SpeechSegment[];
}

export interface SpeechOptions {
  signal: AbortSignal;
  /** ISO code, to stop Whisper from guessing the language. */
  language?: string;
}

interface WhisperResponse {
  text?: unknown;
  language?: unknown;
  segments?: { no_speech_prob?: number; avg_logprob?: number }[];
}

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
}

/**
 * Groq over REST; no SDK dependency. Server-only: holds the API key. The caller passes the time limit, because one
 * recording takes two or three calls. Errors never quote a reply: Groq's can contain what the visitor said.
 */
export class GroqClient {
  private readonly apiKey: string;

  constructor({ apiKey }: { apiKey: string }) {
    this.apiKey = apiKey;
  }

  /** The words in a recording, in the language spoken. */
  async writeDown(audio: Blob, fileName: string, { signal, language }: SpeechOptions): Promise<SpeechText> {
    const body = new FormData();
    body.append("file", audio, fileName);
    body.append("model", SPEECH_MODEL);
    body.append("response_format", "verbose_json");
    body.append("temperature", "0");
    if (language) body.append("language", language);

    const reply = await this.post<WhisperResponse>("audio/transcriptions", { body, signal });
    if (typeof reply.text !== "string" || typeof reply.language !== "string") throw new LlmError("Groq returned no transcript");
    return {
      text: reply.text.trim(),
      language: reply.language,
      segments: (reply.segments ?? []).map((s) => ({ noSpeech: s.no_speech_prob ?? 0, logprob: s.avg_logprob ?? 0 })),
    };
  }

  async complete(request: Omit<CompletionRequest, "audio">, signal: AbortSignal): Promise<string> {
    const reply = await this.post<ChatResponse>("chat/completions", {
      signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: TEXT_MODEL,
        temperature: request.temperature ?? 0.8,
        reasoning_effort: "low",
        ...(request.json ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user },
        ],
      }),
    });
    const text = reply.choices?.[0]?.message?.content;
    if (!text) throw new LlmError("Groq returned no text");
    return text;
  }

  private async post<T extends object>(path: string, init: RequestInit): Promise<T> {
    try {
      const response = await fetch(`${ENDPOINT}/${path}`, {
        ...init,
        method: "POST",
        headers: { ...init.headers, authorization: `Bearer ${this.apiKey}` },
      });
      if (!response.ok) throw new LlmError(`Groq returned ${response.status}`, response.status);
      const reply: unknown = await response.json();
      if (!reply || typeof reply !== "object") throw new LlmError("Groq's reply was unreadable");
      return reply as T;
    } catch (error: unknown) {
      if (error instanceof LlmError) throw error;
      if (error instanceof SyntaxError) throw new LlmError("Groq's reply was unreadable");
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new LlmError(timedOut ? "Groq took too long" : "Groq could not be reached", undefined, timedOut);
    }
  }
}
