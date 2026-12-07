import type {
  FixErrorResponse,
  FixQuestionsResponse,
  FixRewriteRequest,
  FixRewriteResponse,
} from "@/lib/fix/schema";
import type { RewriteResult } from "@/lib/fix/savedCode";

export const NETWORK_MESSAGE = "Couldn't reach the editor. Check your connection and try again.";

export type QuestionsResult = { ok: true; data: FixQuestionsResponse } | { ok: false; message: string; status: number; reason?: string };

export async function postJson(path: string, payload: unknown): Promise<{ status: number; body: unknown }> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { status: response.status, body: await response.json() };
}

/** 2–3 interview questions about the vague parts of a post. */
export async function fetchQuestions(post: string): Promise<QuestionsResult> {
  try {
    const { status, body } = await postJson("/api/fix/questions", { post });
    return status === 200
      ? { ok: true, data: body as FixQuestionsResponse }
      : { ok: false, status, message: (body as FixErrorResponse).message, reason: (body as { reason?: string }).reason };
  } catch {
    return { ok: false, status: 0, message: NETWORK_MESSAGE };
  }
}

/** Rewrites the post with only the author's facts. Status 402: no fixes left (free or on the code), or an ended code. 0: network failure. */
export async function rewritePost(request: FixRewriteRequest): Promise<RewriteResult> {
  try {
    const { status, body } = await postJson("/api/fix/rewrite", request);
    if (status === 200) return { ok: true, data: body as FixRewriteResponse };
    const failure = body as FixErrorResponse;
    return {
      ok: false,
      status,
      message: failure.message,
      codeProblem: failure.error === "code" ? failure.reason : undefined,
      reason: (body as { reason?: string }).reason,
    };
  } catch {
    return { ok: false, status: 0, message: NETWORK_MESSAGE };
  }
}
