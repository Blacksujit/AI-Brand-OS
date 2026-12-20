import { createHmac } from "node:crypto";

const DAY_SECONDS = 86_400;
const DAILY_KEPT_DAYS = 2;
const CODE_KEPT_DAYS = 7;

/** Each scope has its own allowance. Fixes and Monday briefs share "fix" (spec 004 ADR-004). */
export type QuotaScope = "fix" | "roast" | "studio" | "waitlist" | "invite" | "signin" | "sync" | "questions" | "model";

/** The name of one count, and when the store may delete it. */
export interface QuotaKey {
  id: string;
  /** Unix seconds; null for a count that is kept. */
  expiresAt: number | null;
}

export interface QuotaKeysOptions {
  /** Keeps previews away from live counts. */
  namespace: string;
  scope: QuotaScope;
  /** Changing it starts every count again at 0. */
  secret: string;
}

/** Names counts without storing whose they are: addresses and codes only appear as keyed hashes (spec 009 FR-006). */
export class QuotaKeys {
  private readonly options: QuotaKeysOptions;

  constructor(options: QuotaKeysOptions) {
    this.options = options;
  }

  private id(subject: string): string {
    const { namespace, scope, secret } = this.options;
    return `${namespace}:${scope}:${createHmac("sha256", secret).update(subject).digest("hex")}`;
  }

  /** One visitor's count for one UTC day. */
  daily(ip: string, now: Date): QuotaKey {
    const day = now.toISOString().slice(0, 10);
    return { id: this.id(`ip:${ip}:${day}`), expiresAt: Math.floor(now.getTime() / 1000) + DAILY_KEPT_DAYS * DAY_SECONDS };
  }

  /** A count that never resets, e.g. a signed-in user's free rewrites (spec 035 D1). */
  lifetime(subject: string): QuotaKey {
    return { id: this.id(`lifetime:${subject}`), expiresAt: null };
  }

  /** A code's count for its whole life. `expiresOn` is its last day (YYYY-MM-DD, UTC, inclusive). */
  code(code: string, expiresOn: string | null): QuotaKey {
    const expiresAt = expiresOn === null ? null : Date.parse(expiresOn) / 1000 + (1 + CODE_KEPT_DAYS) * DAY_SECONDS;
    return { id: this.id(`code:${code.toUpperCase()}`), expiresAt };
  }
}
