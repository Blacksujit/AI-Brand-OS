import { retryWhenBusy, type Wait } from "@/lib/llm/busy";
import type { CompletionRequest, LlmClient } from "@/lib/llm/types";
import { buildJudgeUserPrompt, JUDGE_SYSTEM_PROMPT, JUDGE_TEMPERATURE } from "@/lib/prompts/judge";
import { verifySpans, type JudgeSpan } from "@/lib/judge/spans";

export type JudgeLabel = "generic" | "mixed" | "specific";

const LABELS: readonly JudgeLabel[] = ["generic", "mixed", "specific"];

export interface JudgeResult {
  label: JudgeLabel;
  /** 0 to 100, how generic the post is. Same direction as the rule score. */
  score: number;
  /** Only spans found verbatim in the post. */
  spans: JudgeSpan[];
}

/** The model answered, but not in a shape we can use. Counts as a failed read, never as "clean". */
export class JudgeError extends Error {}

/** Pulls the JSON out of model output (tolerates ```json fences) and checks its shape. */
export function parseJudge(raw: string, post: string): JudgeResult {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) throw new JudgeError("No JSON object in judge output");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new JudgeError("Judge output was not valid JSON");
  }
  const { label, score, spans } = (parsed ?? {}) as Record<string, unknown>;
  if (typeof label !== "string" || !LABELS.includes(label as JudgeLabel)) throw new JudgeError("Missing or unknown label");
  if (typeof score !== "number" || !Number.isFinite(score)) throw new JudgeError("Missing score");
  if (!Array.isArray(spans)) throw new JudgeError("Missing spans");
  const candidates = spans.flatMap((item): JudgeSpan[] => {
    const { text, reason } = (item ?? {}) as Record<string, unknown>;
    return typeof text === "string" ? [{ text, reason: typeof reason === "string" ? reason : "" }] : [];
  });
  return {
    label: label as JudgeLabel,
    score: Math.max(0, Math.min(100, Math.round(score))),
    spans: verifySpans(post, candidates),
  };
}

/** Asks the model to read one post. Throws LlmError or JudgeError; the caller says so instead of guessing. */
export class Judge {
  private readonly llm: LlmClient;
  private readonly wait?: Wait;

  constructor(llm: LlmClient, wait?: Wait) {
    this.llm = llm;
    this.wait = wait;
  }

  async read(post: string): Promise<JudgeResult> {
    const request: CompletionRequest = {
      system: JUDGE_SYSTEM_PROMPT,
      user: buildJudgeUserPrompt(post),
      json: true,
      temperature: JUDGE_TEMPERATURE,
    };
    const raw = await retryWhenBusy(() => this.llm.complete(request), this.wait);
    return parseJudge(raw, post);
  }
}
