import { NextResponse } from "next/server";
import type { RefusalReason } from "@/lib/gate/classify";
import { GATE_COPY } from "@/lib/gate/copy";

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
