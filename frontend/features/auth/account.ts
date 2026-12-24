import { CODE_COPY } from "@/features/auth/copy";
import type { FixAllowanceResponse } from "@/lib/fix/schema";

/** Who is signed in and what they have left, for the account menu and /home (spec 036 S3). */
export type AccountView =
  | { signedIn: false }
  | { signedIn: true; email: string | null; firstName: string | null; allowance: FixAllowanceResponse | null };

type Fetch = typeof fetch;

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

function asAllowance(body: unknown): FixAllowanceResponse | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (b.plan === "expired") return { plan: "expired" };
  if (!isCount(b.remaining) || !isCount(b.limit)) return null;
  if (b.plan === "free") return { plan: "free", remaining: b.remaining, limit: b.limit };
  if (b.plan === "pro" && (b.expiresOn === null || typeof b.expiresOn === "string")) {
    return { plan: "pro", remaining: b.remaining, limit: b.limit, expiresOn: b.expiresOn };
  }
  return null;
}

async function readJson(fetchFn: Fetch, url: string, init?: RequestInit): Promise<{ ok: boolean; body: unknown } | null> {
  try {
    const response = await fetchFn(url, { cache: "no-store", credentials: "same-origin", ...init });
    return { ok: response.ok, body: await response.json().catch(() => null) };
  } catch {
    return null;
  }
}

function askAllowance(fetchFn: Fetch, accessCode: string): Promise<{ ok: boolean; body: unknown } | null> {
  return readJson(fetchFn, "/api/fix/allowance", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(accessCode ? { accessCode } : {}),
  });
}

/** What is left to use. Any error or odd answer is `null`: the screen then omits the number rather than guess one. */
export async function readAllowance(fetchFn: Fetch, accessCode: string): Promise<FixAllowanceResponse | null> {
  const reply = await askAllowance(fetchFn, accessCode);
  return reply?.ok ? asAllowance(reply.body) : null;
}

export type CodeCheck =
  | { status: "on"; expiresOn: string | null; remaining: number }
  | { status: "ended" | "usedUp" }
  /** `serverMessage` is the server's own reason, when it gave one. */
  | { status: "unknown" | "unavailable"; serverMessage: string | null };

/** Checks a code without using a post. `on` only when it gives Pro right now. */
export async function checkCode(fetchFn: Fetch, code: string): Promise<CodeCheck> {
  const reply = await askAllowance(fetchFn, code);
  if (!reply?.ok) {
    const body = (reply?.body ?? {}) as { error?: unknown; message?: unknown };
    const refused = body.error === "code" || body.error === "validation";
    return { status: refused ? "unknown" : "unavailable", serverMessage: text(body.message) };
  }
  const allowance = asAllowance(reply.body);
  if (allowance?.plan === "expired") return { status: "ended" };
  if (allowance?.plan !== "pro") return { status: "unavailable", serverMessage: null };
  if (allowance.remaining === 0) return { status: "usedUp" };
  return { status: "on", expiresOn: allowance.expiresOn, remaining: allowance.remaining };
}

/** The same check, worded for the "Have an access code?" field. */
export async function checkAccessCode(fetchFn: Fetch, code: string): Promise<{ ok: boolean; message: string }> {
  const check = await checkCode(fetchFn, code);
  switch (check.status) {
    case "on":
      return { ok: true, message: CODE_COPY.started(check.expiresOn, check.remaining) };
    case "ended":
      return { ok: false, message: CODE_COPY.expired };
    case "usedUp":
      return { ok: false, message: CODE_COPY.usedUp };
    default:
      return { ok: false, message: check.serverMessage ?? CODE_COPY.failed };
  }
}

const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/** How long the way back from Google waits before it shows the sign-in screen instead. */
const CONFIRM_TIMEOUT_MS = 8000;

export type ConfirmedSignIn =
  | { signedIn: false }
  | { signedIn: true; firstName: string | null; allowance: FixAllowanceResponse | null };

/**
 * For the screen that says "You're in" after Google (spec 038). The opposite of `readAccount`: only the server's own
 * yes counts, so an error, a timeout or an odd answer is "not signed in" and the person can sign in again.
 */
export async function confirmSignIn(
  fetchFn: Fetch,
  accessCode: string,
  timeoutMs = CONFIRM_TIMEOUT_MS,
): Promise<ConfirmedSignIn> {
  const limited: Fetch = (input, init) => fetchFn(input, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const [status, allowance] = await Promise.all([
    readJson(limited, "/api/auth/status"),
    readAllowance(limited, accessCode),
  ]);
  const body = (status?.ok && status.body && typeof status.body === "object" ? status.body : {}) as Record<string, unknown>;
  if (body.signedIn !== true) return { signedIn: false };
  return { signedIn: true, firstName: text(body.firstName), allowance };
}

/** Who to name on a screen that works signed in or out. Never waits for the count; an error means no name. */
export async function readFirstName(fetchFn: Fetch): Promise<{ signedIn: boolean; firstName: string | null }> {
  const status = await readJson(fetchFn, "/api/auth/status");
  const body = (status?.ok && status.body && typeof status.body === "object" ? status.body : {}) as Record<string, unknown>;
  const signedIn = body.signedIn === true;
  return { signedIn, firstName: signedIn ? text(body.firstName) : null };
}

/**
 * Call only when the browser holds a session cookie. If the status check itself fails, the person is still shown as
 * signed in (with no name), so Sign out stays reachable; only the server's own "signed out" hides the menu.
 */
export async function readAccount(fetchFn: Fetch, accessCode: string): Promise<AccountView> {
  const [status, allowance] = await Promise.all([readJson(fetchFn, "/api/auth/status"), readAllowance(fetchFn, accessCode)]);
  const body = (status?.ok && status.body && typeof status.body === "object" ? status.body : {}) as Record<string, unknown>;
  if (body.signedIn === false) return { signedIn: false };
  return { signedIn: true, email: text(body.email), firstName: text(body.firstName), allowance };
}
