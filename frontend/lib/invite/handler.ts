import { inviteToken, matchCode } from "@/lib/invite/invite";

export const INVITE_COPY = {
  wrong: "That code isn't right. Check it, or ask whoever sent it.",
  rate: "Too many tries from this connection today. Try again tomorrow.",
  unavailable: "Access codes can't be checked right now. Try again in a few minutes.",
  body: "Enter your access code.",
} as const;

export type InviteResult =
  | { status: 200; body: { ok: true }; token: string }
  | { status: 400 | 401 | 429 | 503; body: { error: "validation" | "wrong" | "rate" | "unavailable"; message: string } };

export interface InviteDeps {
  codes: readonly string[];
  /** Empty when `QUOTA_HASH_SECRET` is not set: the gate then stays closed. */
  secret: string;
  allow: (ip: string) => Promise<boolean>;
  log: (line: string) => void;
}

const MAX_BODY_CHARS = 500;
const MAX_CODE_CHARS = 100;

const fail = (status: 400 | 401 | 429 | 503, error: "validation" | "wrong" | "rate" | "unavailable", message: string): InviteResult => ({
  status,
  body: { error, message },
});

/** Never logs the code the visitor typed, right or wrong. */
export async function handleInvite(rawBody: string, ip: string, { codes, secret, allow, log }: InviteDeps): Promise<InviteResult> {
  if (codes.length === 0 || secret === "") {
    log("[invite] not configured: set INVITE_CODES and QUOTA_HASH_SECRET");
    return fail(503, "unavailable", INVITE_COPY.unavailable);
  }
  if (rawBody.length > MAX_BODY_CHARS) return fail(400, "validation", INVITE_COPY.body);
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return fail(400, "validation", INVITE_COPY.body);
  }
  const code = typeof json === "object" && json !== null ? (json as Record<string, unknown>).code : undefined;
  if (typeof code !== "string" || code.trim() === "" || code.length > MAX_CODE_CHARS) return fail(400, "validation", INVITE_COPY.body);

  if (!(await allow(ip))) {
    log("[invite] rate limited");
    return fail(429, "rate", INVITE_COPY.rate);
  }
  const match = matchCode(code, codes, secret);
  if (match === null) {
    log("[invite] wrong code");
    return fail(401, "wrong", INVITE_COPY.wrong);
  }
  log("[invite] accepted");
  return { status: 200, body: { ok: true }, token: inviteToken(match, secret) };
}
