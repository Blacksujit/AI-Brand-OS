import type { CodeProblem, FixRewriteResponse } from "./schema";

export type RewriteResult =
  | { ok: true; data: FixRewriteResponse }
  /** `codeProblem` is set when the access code was refused: ended, unknown or out of fixes. */
  | { ok: false; status: number; message: string; codeProblem?: CodeProblem };

export interface SavedCodeOutcome {
  outcome: RewriteResult;
  /** Why the saved code didn't count; null when it was accepted or never judged. */
  codeProblem: CodeProblem | null;
}

/**
 * Rewrites with the code saved in this browser. If that code is refused, sends the request once more without it, so the
 * visitor gets the free fixes rather than being blocked (spec 03 F5b, F5c). Not for a code just typed: a typo must not cost a free fix.
 */
export async function rewriteWithSavedCode<Request extends { accessCode?: string }>(
  send: (request: Request) => Promise<RewriteResult>,
  request: Request,
): Promise<SavedCodeOutcome> {
  const outcome = await send(request);
  if (outcome.ok || !outcome.codeProblem) return { outcome, codeProblem: null };
  return { outcome: await send({ ...request, accessCode: undefined }), codeProblem: outcome.codeProblem };
}
