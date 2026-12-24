import type { BriefErrorResponse, BriefRequest, BriefResponse } from "@/lib/brief/schema";
import { announcePostUsed } from "@/features/offer/postUsed";
import { NETWORK_MESSAGE, postJson } from "@/features/redpen/api";

export type BriefOutcome =
  | { ok: true; data: BriefResponse }
  | { ok: false; error: BriefErrorResponse["error"]; message: string };

/** One post from the answers. "pro" and "quota" errors mean the access code needs attention. */
export async function writeBrief(request: BriefRequest): Promise<BriefOutcome> {
  try {
    const { status, body } = await postJson("/api/brief", request);
    if (status === 200) {
      announcePostUsed();
      return { ok: true, data: body as BriefResponse };
    }
    const { error, message } = body as BriefErrorResponse;
    return { ok: false, error, message };
  } catch {
    return { ok: false, error: "unavailable", message: NETWORK_MESSAGE };
  }
}
