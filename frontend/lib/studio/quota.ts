/**
 * Generation quota. Free visitors get a small daily allowance per IP; a paid access code raises it.
 * MemoryQuotaStore is per server instance and resets on cold start (best effort, documented in
 * docs/mvp/01_POST_STUDIO_SPEC.md). Swap in a KV-backed QuotaStore without changing callers.
 */

export interface QuotaStore {
  /** Returns the usage count after incrementing, or the current count if `peek` is true. */
  count(key: string, peek: boolean): Promise<number>;
}

export class MemoryQuotaStore implements QuotaStore {
  private readonly counts = new Map<string, number>();

  async count(key: string, peek: boolean): Promise<number> {
    const current = this.counts.get(key) ?? 0;
    if (peek) return current;
    const next = current + 1;
    this.counts.set(key, next);
    return next;
  }
}

export interface AccessCode {
  limit: number;
  /** Last day the code works (UTC, inclusive), as YYYY-MM-DD. Null for pay-once pack codes, which never expire. */
  expiresOn: string | null;
}

export type CodeStatus = "valid" | "expired" | "unknown";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses "CODE:limit[:YYYY-MM-DD],..." into a lookup. The date is for subscription codes (spec 04 Phase A).
 * Malformed entries (bad limit, or a date that isn't YYYY-MM-DD) are skipped.
 */
export function parseAccessCodes(raw: string | undefined): Map<string, AccessCode> {
  const codes = new Map<string, AccessCode>();
  for (const entry of (raw ?? "").split(",")) {
    const [code, limit, expiresOn, ...rest] = entry.split(":").map((part) => part.trim());
    const parsed = Number(limit);
    const dateOk = expiresOn === undefined || (DATE.test(expiresOn) && !Number.isNaN(Date.parse(expiresOn)));
    if (code && Number.isInteger(parsed) && parsed > 0 && dateOk && rest.length === 0) {
      codes.set(code.toUpperCase(), { limit: parsed, expiresOn: expiresOn ?? null });
    }
  }
  return codes;
}

export interface QuotaDecision {
  allowed: boolean;
  remaining: number;
  /** Key to charge once the generation succeeds. */
  key: string;
}

export interface QuotaPolicy {
  freeDailyLimit: number;
  accessCodes: Map<string, AccessCode>;
}

export class QuotaGuard {
  private readonly store: QuotaStore;
  private readonly policy: QuotaPolicy;

  constructor(store: QuotaStore, policy: QuotaPolicy) {
    this.store = store;
    this.policy = policy;
  }

  private resolve(ip: string, accessCode: string | undefined, now: Date): { key: string; limit: number } {
    const code = accessCode?.toUpperCase();
    const entry = code ? this.policy.accessCodes.get(code) : undefined;
    if (code && entry && this.codeStatus(code, now) === "valid") return { key: `code:${code}`, limit: entry.limit };
    const day = now.toISOString().slice(0, 10);
    return { key: `ip:${ip}:${day}`, limit: this.policy.freeDailyLimit };
  }

  async check(ip: string, accessCode: string | undefined, now: Date = new Date()): Promise<QuotaDecision> {
    const { key, limit } = this.resolve(ip, accessCode, now);
    const used = await this.store.count(key, true);
    return { allowed: used < limit, remaining: Math.max(0, limit - used), key };
  }

  /** Charges one generation; returns what is left. */
  async charge(decision: QuotaDecision): Promise<number> {
    await this.store.count(decision.key, false);
    return Math.max(0, decision.remaining - 1);
  }

  /** "expired" once the UTC day after `expiresOn` begins. */
  codeStatus(accessCode: string | undefined, now: Date = new Date()): CodeStatus {
    const entry = accessCode ? this.policy.accessCodes.get(accessCode.toUpperCase()) : undefined;
    if (!entry) return "unknown";
    if (entry.expiresOn && now.toISOString().slice(0, 10) > entry.expiresOn) return "expired";
    return "valid";
  }

  /** True only for a code that exists and hasn't expired. */
  isKnownCode(accessCode: string | undefined, now: Date = new Date()): boolean {
    return this.codeStatus(accessCode, now) === "valid";
  }
}
