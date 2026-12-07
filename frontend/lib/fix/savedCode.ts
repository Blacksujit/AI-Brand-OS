import type { CodeProblem, FixRewriteRequest, FixRewriteResponse } from "./schema";

export type RewriteResult =
  | { ok: true; data: FixRewriteResponse }
  /** `codeProblem` is set only when the access code itself was refused, not when its fixes are used up. */
  | { ok: false; status: number; message: string; codeProblem?: CodeProblem };

export interface SavedCodeOutcome {
  outcome: RewriteResult;
  /** Why the saved code was dropped; null when it was accepted or never judged. */
  codeProblem: CodeProblem | null;
}

/**
 * Rewrites with the code saved in this browser. If that code has ended, sends the request once more without it, so the
 * visitor is back on Free rather than blocked (spec 03 F5b). Not for a code just typed: a typo must not cost a free fix.
 */
export async function rewriteWithSavedCode(
  send: (request: FixRewriteRequest) => Promise<RewriteResult>,
  request: FixRewriteRequest,
): Promise<SavedCodeOutcome> {
  const outcome = await send(request);
  if (outcome.ok || !outcome.codeProblem) return { outcome, codeProblem: null };
  return { outcome: await send({ ...request, accessCode: undefined }), codeProblem: outcome.codeProblem };
}
