import { TALK_LIMITS, type TalkRecording } from "@/lib/talk/schema";

export interface Transcript {
  /** English, at most TALK_LIMITS.textMax characters. */
  text: string;
  promptVersion: string;
}

/** Turns a recording into English text. */
export interface Transcriber {
  /** What was said, or null when there was no clear speech. Throws when the provider failed. */
  transcribe(recording: TalkRecording): Promise<Transcript | null>;
}

export interface NamedTranscriber {
  name: string;
  transcriber: Transcriber;
}

/** Told which provider failed and why; never given audio or text. */
export type OnProviderFailure = (provider: string, reason: string) => void;

/** Asks each provider once, in order, until one answers (ADR-007). "Nothing heard" is an answer. */
export class TranscriberChain implements Transcriber {
  private readonly providers: readonly NamedTranscriber[];
  private readonly onFailure: OnProviderFailure;

  constructor(providers: readonly NamedTranscriber[], onFailure: OnProviderFailure) {
    this.providers = providers;
    this.onFailure = onFailure;
  }

  async transcribe(recording: TalkRecording): Promise<Transcript | null> {
    let lastError: unknown = new Error("No transcriber configured");
    for (const { name, transcriber } of this.providers) {
      try {
        return await transcriber.transcribe(recording);
      } catch (error: unknown) {
        this.onFailure(name, error instanceof Error ? error.message : "unknown");
        lastError = error;
      }
    }
    throw lastError;
  }
}

/** The model's English text, ready for the post box; null when it is blank. */
export function toTranscript(english: string, promptVersion: string): Transcript | null {
  const text = cutBetweenWords(english.trim(), TALK_LIMITS.textMax);
  return text ? { text, promptVersion } : null;
}

function cutBetweenWords(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  return cut.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd();
}
