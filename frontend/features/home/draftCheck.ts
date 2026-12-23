import { HOME_COPY } from "@/features/home/copy";
import { classifyPost } from "@/lib/gate/classify";
import { GATE_COPY } from "@/lib/gate/copy";
import { DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS } from "@/lib/gate/defaults";
import { POST_TOO_LONG, POST_TOO_SHORT, ROAST_LIMITS } from "@/lib/roast/schema";

export type DraftProblem = { kind: "empty" | "refused" | "short" | "long"; message: string };
export type DraftCheck = { kind: "ok" } | DraftProblem;

/**
 * Whether /api/roast would take this text, asked before leaving /home (spec 038). Same rules and words as the server.
 * Refused comes before short: "we can't open links" helps more than "too short" for a pasted link.
 */
export function checkDraft(text: string): DraftCheck {
  const post = text.trim();
  if (post === "") return { kind: "empty", message: HOME_COPY.firstRun.needDraft };
  const verdict = classifyPost(post, DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS);
  if (verdict.kind === "refused") return { kind: "refused", message: GATE_COPY[verdict.reason] };
  if (post.length < ROAST_LIMITS.postMin) return { kind: "short", message: POST_TOO_SHORT };
  if (post.length > ROAST_LIMITS.postMax) return { kind: "long", message: POST_TOO_LONG };
  return { kind: "ok" };
}

/** What stays on screen after an edit: the same problem holds, so the page doesn't jump; any other waits to be judged afresh. */
export function problemWhileTyping(shown: DraftProblem | null, text: string): DraftProblem | null {
  const check = checkDraft(text);
  return shown && check.kind !== "ok" && check.kind === shown.kind ? check : null;
}
