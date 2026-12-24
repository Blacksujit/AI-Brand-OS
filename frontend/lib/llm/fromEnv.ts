import { BackupLlm } from "@/lib/llm/backup";
import { withDeadline } from "@/lib/llm/deadline";
import { GeminiClient } from "@/lib/llm/gemini";
import { GroqTextClient } from "@/lib/llm/groqText";
import { SecondModelLlm } from "@/lib/llm/secondModel";
import type { LlmClient } from "@/lib/llm/types";

// gemini-2.5-* returns 404 for projects created after Google's 2026 cutover; 3.8-flash exceeded a 25s budget
// (thinking), so the low-latency flash-lite tier is the default. Override with GEMINI_MODEL.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Asked when the default model is busy or over its limit (15 calls a minute on the free tier). Google counts limits
// per model, and it is the same provider, so the privacy page stays true.
const SECOND_MODEL = "gemini-3.1-flash-lite";

// Fast enough to answer after a slow refusal, and closest to flash-lite at keeping the author's meaning
// (docs/mvp/03_FIX_IT_SPEC.md). A preview model: Groq may withdraw it at short notice.
const BACKUP_MODEL = "qwen/qwen3.8-27b";

/**
 * Must end before the rewrite route's maxDuration of 30 s, with 2 s left to reserve and give back a fix.
 * Without a backup only primaryMs applies: two calls and the 1.5 s wait for a busy model, 29.5 s at most.
 */
const REWRITE_TIME = { totalMs: 27_000, primaryMs: 13_000, backupMs: 6_000 } as const;

/**
 * Builds the configured LLM client, or null when no API key is set (callers degrade gracefully).
 * GEMINI_MODEL picks one model and only that one, so an eval measures what it names.
 */
export function createLlmFromEnv(timeoutMs: number): LlmClient | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const chosen = process.env.GEMINI_MODEL?.trim();
  if (chosen) return new GeminiClient({ apiKey, model: chosen, timeoutMs });
  return new SecondModelLlm({
    first: new GeminiClient({ apiKey, model: DEFAULT_MODEL, timeoutMs }),
    second: new GeminiClient({ apiKey, model: SECOND_MODEL, timeoutMs }),
    timeoutMs,
  });
}

/** Must end before the questions route's maxDuration of 20 s, with the fallback questions still to build. */
const QUESTIONS_TIME = { totalMs: 15_000, primaryMs: 7_000, backupMs: 6_000 } as const;

/**
 * The client for one round of questions: Gemini, then Groq when Gemini is busy, over its limit or too slow.
 * Slow counts here because the route has a deterministic fallback and a visitor is waiting on this screen.
 */
export function createQuestionsLlmFromEnv(onEvent: (message: string) => void): LlmClient | null {
  const { totalMs, primaryMs, backupMs } = QUESTIONS_TIME;
  const primary = createLlmFromEnv(primaryMs);
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!primary || !apiKey) return primary;
  const backup = new GroqTextClient({ apiKey, model: BACKUP_MODEL, timeoutMs: backupMs });
  return new BackupLlm({ primary, backup, totalMs, backupMs, alsoOnTimeout: true, onEvent });
}

/**
 * The client for one rewrite: Gemini, with Groq behind it when GROQ_API_KEY is set. Null without a Gemini key.
 * `endsAt` is when every call must be over (see modelDeadline).
 */
export function createRewriteLlmFromEnv(onEvent: (message: string) => void, endsAt: number): LlmClient | null {
  const { totalMs, primaryMs, backupMs } = REWRITE_TIME;
  const primary = createLlmFromEnv(primaryMs);
  // On Netlify a changed key only takes effect after a new build, and a build needs a changed file in frontend/.
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!primary) return null;
  if (!apiKey) return withDeadline(primary, endsAt);
  const backup = new GroqTextClient({ apiKey, model: BACKUP_MODEL, timeoutMs: backupMs });
  return new BackupLlm({ primary, backup, totalMs: Math.min(totalMs, endsAt - Date.now()), backupMs, onEvent });
}
