import { extractJson, FixParseError } from "@/lib/fix/core";
import type { GroqClient, SpeechText } from "@/lib/llm/groq";
import { GROQ_TALK_PROMPT_VERSION, GROQ_TALK_SYSTEM_PROMPT } from "@/lib/prompts/talk";
import { TALK_LIMITS, type TalkAudioType, type TalkRecording } from "@/lib/talk/schema";
import { hasSpeech } from "@/lib/talk/silence";
import { toTranscript, type Transcriber, type Transcript } from "@/lib/talk/transcriber";

/** Groq reads the format from the file's name. */
const FILE_NAMES: Record<TalkAudioType, string> = { "audio/webm": "recording.webm", "audio/mp4": "recording.mp4" };
const UNDERSTOOD: ReadonlySet<string> = new Set(["english", "hindi"]);

/** Whisper writes down the original words, then a text model makes them English (ADR-007). Throws LlmError or FixParseError. */
export class GroqTranscriber implements Transcriber {
  private readonly groq: GroqClient;
  private readonly timeoutMs: number;

  constructor(groq: GroqClient, timeoutMs: number = TALK_LIMITS.groqMs) {
    this.groq = groq;
    this.timeoutMs = timeoutMs;
  }

  async transcribe(recording: TalkRecording): Promise<Transcript | null> {
    const signal = AbortSignal.timeout(this.timeoutMs);
    const speech = await this.writeDown(recording, signal);
    if (!speech) return null;

    const raw = await this.groq.complete({ system: GROQ_TALK_SYSTEM_PROMPT, user: speech.text, json: true, temperature: 0 }, signal);
    const { english } = extractJson(raw);
    if (typeof english !== "string") throw new FixParseError("Transcript in the wrong shape");
    return toTranscript(english, GROQ_TALK_PROMPT_VERSION);
  }

  private async writeDown({ mimeType, bytes }: TalkRecording, signal: AbortSignal): Promise<SpeechText | null> {
    const audio = new Blob([new Uint8Array(bytes)], { type: mimeType });
    const speech = await this.groq.writeDown(audio, FILE_NAMES[mimeType], { signal });
    if (!hasSpeech(speech)) return null;
    if (UNDERSTOOD.has(speech.language.toLowerCase())) return speech;
    // Hindi taken for Urdu loses numbers; asked for as Hindi they are right (T020).
    const asHindi = await this.groq.writeDown(audio, FILE_NAMES[mimeType], { signal, language: "hi" });
    return hasSpeech(asHindi) ? asHindi : null;
  }
}
