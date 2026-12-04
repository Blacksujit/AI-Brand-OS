import { GeminiClient } from "@/lib/llm/gemini";
import type { LlmClient } from "@/lib/llm/types";

// gemini-2.5-* returns 404 for projects created after Google's 2026 cutover; 3.8-flash exceeded a 25s budget
// (thinking), so the low-latency flash-lite tier is the default. Override with GEMINI_MODEL.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

/** Builds the configured LLM client, or null when no API key is set (callers degrade gracefully). */
export function createLlmFromEnv(timeoutMs: number): LlmClient | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return new GeminiClient({ apiKey, model, timeoutMs });
}
