import { NextResponse } from "next/server";
import { classifyPost, type RefusalReason } from "@/lib/gate/classify";
import { GATE_COPY } from "@/lib/gate/copy";
import { DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS } from "@/lib/gate/defaults";

export type GateRoute = "roast" | "questions" | "rewrite";

export interface NotAPostResponse {
  error: "not_a_post";
  reason: RefusalReason;
  message: string;
}

/** The 422 a route returns for a refused paste, plus one content-free log line (no text, no IP). */
export function refusalResponse(reason: RefusalReason, route: GateRoute): NextResponse<NotAPostResponse> {
  console.info(`[gate] refused route=${route} reason=${reason}`);
  return NextResponse.json({ error: "not_a_post", reason, message: GATE_COPY[reason] }, { status: 422 });
}

/** What a route does with a paste: send `refusal` when set; otherwise carry on, scoring only when `scorable`. */
export interface GateOutcome {
  refusal: NextResponse<NotAPostResponse> | null;
  /** Why it was refused; null when it wasn't. */
  reason: RefusalReason | null;
  /** False when the English-only score can't read the post (not-english); questions and rewrite still run. */
  scorable: boolean;
}

/**
 * Runs the junk filter for a route. Call it right after schema validation, before scoring, quota and any
 * model call (spec 002 FR-007).
 */
export function gatePost(post: string, route: GateRoute): GateOutcome {
  const verdict = classifyPost(post, DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS);
  if (verdict.kind === "refused") return { refusal: refusalResponse(verdict.reason, route), reason: verdict.reason, scorable: false };
  return { refusal: null, reason: null, scorable: verdict.kind === "post" };
}
