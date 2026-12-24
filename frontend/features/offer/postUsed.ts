/** Fired on window when the server has written a post, so the account menu stops showing the old number left. */
export const POST_USED = "plainspoke:post-used";

export function announcePostUsed(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(POST_USED));
}
