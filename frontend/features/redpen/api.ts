import type {
  FixErrorResponse,
  FixQuestionsResponse,
  FixRewriteRequest,
  FixRewriteResponse,
} from "@/lib/fix/schema";

export const NETWORK_MESSAGE = "Couldn't reach the editor. Check your connection and try again.";

export type QuestionsResult = { ok: true; data: FixQuestionsResponse } | { ok: false; message: string };

export type RewriteResult =
  | { ok: true; data: FixRewriteResponse }
  | { ok: false; status: number; message: string };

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
      : { ok: false, message: (body as FixErrorResponse).message };
  } catch {
    return { ok: false, message: NETWORK_MESSAGE };
  }
}

/** Rewrites the post with only the author's facts. Status 402: the free fixes are used up. 0: network failure. */
export async function rewritePost(request: FixRewriteRequest): Promise<RewriteResult> {
  try {
    const { status, body } = await postJson("/api/fix/rewrite", request);
    if (status === 200) return { ok: true, data: body as FixRewriteResponse };
    return { ok: false, status, message: (body as FixErrorResponse).message };
  } catch {
    return { ok: false, status: 0, message: NETWORK_MESSAGE };
  }
}
