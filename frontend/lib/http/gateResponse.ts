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

/**
 * Runs the junk filter for a route. Returns the 422 to send when the paste is refused, or null to carry on.
 * Call it right after schema validation, before scoring, quota and any model call (spec 002 FR-007).
 */
export function gatePost(post: string, route: GateRoute): NextResponse<NotAPostResponse> | null {
  const verdict = classifyPost(post, DEFAULT_GATE_RULES, DEFAULT_GATE_WORDS);
  return verdict.kind === "refused" ? refusalResponse(verdict.reason, route) : null;
}
