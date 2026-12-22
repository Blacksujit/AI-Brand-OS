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

/** Checks a code someone just typed, without using a post. `ok` only when it gives Pro right now; else why not, to show. */
export async function checkAccessCode(fetchFn: Fetch, code: string): Promise<{ ok: boolean; message: string }> {
  const reply = await askAllowance(fetchFn, code);
  if (!reply?.ok) {
    const message = (reply?.body as { message?: unknown } | null | undefined)?.message;
    return { ok: false, message: typeof message === "string" && message !== "" ? message : CODE_COPY.failed };
  }
  const allowance = asAllowance(reply.body);
  if (allowance?.plan === "expired") return { ok: false, message: CODE_COPY.expired };
  if (allowance?.plan !== "pro") return { ok: false, message: CODE_COPY.failed };
  if (allowance.remaining === 0) return { ok: false, message: CODE_COPY.usedUp };
  return { ok: true, message: CODE_COPY.started(allowance.expiresOn, allowance.remaining) };
}

const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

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
