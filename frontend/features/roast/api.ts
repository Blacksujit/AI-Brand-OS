import type { RoastErrorResponse, RoastResponse } from "@/lib/roast/schema";

/** `refused`: the junk filter said the paste is not a post (422), or it is too short or too long (400), as opposed to a server or network failure. */
export type RoastResult = { ok: true; data: RoastResponse } | { ok: false; message: string; refused: boolean };

export async function roastPost(post: string): Promise<RoastResult> {
  try {
    const response = await fetch("/api/roast", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ post }),
    });
    const body: unknown = await response.json();
    return response.ok
      ? { ok: true, data: body as RoastResponse }
      : { ok: false, message: (body as RoastErrorResponse).message, refused: response.status === 422 || response.status === 400 };
  } catch {
    return { ok: false, message: "Couldn't reach the judge. Check your connection and try again.", refused: false };
  }
}

/** Absolute share URL for a result; falls back to the home page when the card is unsigned. */
export function shareUrl(origin: string, token: string | null): string {
  return token ? `${origin}/r?c=${encodeURIComponent(token)}` : origin;
}
