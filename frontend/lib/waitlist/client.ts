export type JoinOutcome = { kind: "joined" } | { kind: "refused"; message: string };

const OFFLINE = "Couldn't reach us. Check your connection and try again.";

/** One call to /api/waitlist. Always answers with a message a visitor can act on, and never "joined" on a failure. */
export async function joinWaitlist(
  input: { email: string; note: string; website: string; ref?: string },
  fetchImpl: typeof fetch = fetch,
): Promise<JoinOutcome> {
  let response: Response;
  try {
    response = await fetchImpl("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    return { kind: "refused", message: OFFLINE };
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok && (body as { ok?: unknown } | null)?.ok === true) return { kind: "joined" };
  const message = (body as { message?: unknown } | null)?.message;
  return { kind: "refused", message: typeof message === "string" && message ? message : OFFLINE };
}
