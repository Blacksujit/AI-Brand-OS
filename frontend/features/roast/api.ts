import type { RoastErrorResponse, RoastResponse } from "@/lib/roast/schema";

export type RoastResult = { ok: true; data: RoastResponse } | { ok: false; message: string };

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
      : { ok: false, message: (body as RoastErrorResponse).message };
  } catch {
    return { ok: false, message: "Couldn't reach the judge. Check your connection and try again." };
  }
}

/** Absolute share URL for a result; falls back to the home page when the card is unsigned. */
export function shareUrl(origin: string, token: string | null): string {
  return token ? `${origin}/r?c=${encodeURIComponent(token)}` : origin;
}
