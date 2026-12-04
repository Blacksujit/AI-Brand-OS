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

/** Parses "CODE:limit,CODE2:limit" into a lookup. Malformed entries are skipped. */
export function parseAccessCodes(raw: string | undefined): Map<string, number> {
  const codes = new Map<string, number>();
  for (const entry of (raw ?? "").split(",")) {
    const [code, limit] = entry.split(":").map((part) => part.trim());
    const parsed = Number(limit);
    if (code && Number.isInteger(parsed) && parsed > 0) codes.set(code.toUpperCase(), parsed);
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
  accessCodes: Map<string, number>;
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
    const codeLimit = code ? this.policy.accessCodes.get(code) : undefined;
    if (code && codeLimit) return { key: `code:${code}`, limit: codeLimit };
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

  isKnownCode(accessCode: string | undefined): boolean {
    return Boolean(accessCode && this.policy.accessCodes.has(accessCode.toUpperCase()));
  }
}
