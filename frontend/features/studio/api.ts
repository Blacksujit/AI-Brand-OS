import type { StudioErrorResponse, StudioRequest, StudioResponse } from "@/lib/studio/schema";

export type StudioResult = { ok: true; data: StudioResponse } | { ok: false; error: StudioErrorResponse };

export async function generatePosts(request: StudioRequest): Promise<StudioResult> {
  try {
    const response = await fetch("/api/studio/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    const body: unknown = await response.json();
    return response.ok
      ? { ok: true, data: body as StudioResponse }
      : { ok: false, error: body as StudioErrorResponse };
  } catch {
    return { ok: false, error: { error: "upstream", message: "Couldn't reach the server. Check your connection." } };
  }
}
