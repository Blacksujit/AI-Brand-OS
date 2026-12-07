import { createLlmFromEnv } from "@/lib/llm/fromEnv";
import { GroqClient } from "@/lib/llm/groq";
import { GeminiTranscriber } from "@/lib/talk/geminiTranscriber";
import { GroqTranscriber } from "@/lib/talk/groqTranscriber";
import { TALK_LIMITS, TALK_MODEL } from "@/lib/talk/schema";
import { TranscriberChain, type NamedTranscriber, type OnProviderFailure, type Transcriber } from "@/lib/talk/transcriber";

/** Groq first, Gemini behind it; whichever has a key. Null when neither has. */
export function createTranscriberFromEnv(onFailure: OnProviderFailure): Transcriber | null {
  const providers: NamedTranscriber[] = [];
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) providers.push({ name: "Groq", transcriber: new GroqTranscriber(new GroqClient({ apiKey: groqKey })) });
  const gemini = createLlmFromEnv(TALK_LIMITS.geminiMs, TALK_MODEL);
  if (gemini) providers.push({ name: "Gemini", transcriber: new GeminiTranscriber(gemini) });
  return providers.length > 0 ? new TranscriberChain(providers, onFailure) : null;
}
