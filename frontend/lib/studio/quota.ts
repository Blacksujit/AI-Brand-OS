/**
 * Generation quota. Free visitors get a small daily allowance per IP; a paid access code raises it.
 * A use is taken before the model is called and given back if it fails (spec 009 ADR-002).
 */
import type { QuotaKey, QuotaKeys } from "@/lib/quota/keys";

export interface AddedUse {
  /** The count with this use in it. */
  count: number;
  /** Takes this use back, in the store that counted it. */
  undo: () => Promise<void>;
}

export interface QuotaStore {
  /** Adds 1 as one step, so uses at the same moment each get their own count. */
  add(key: QuotaKey): Promise<AddedUse>;
  /** The count as it stands, without changing it. 0 for a key never counted. */
  peek(key: QuotaKey): Promise<number>;
}

/** Per server instance and gone on a restart: for local runs, and the backup when the real store fails. */
export class MemoryQuotaStore implements QuotaStore {
  private readonly counts = new Map<string, number>();

  async add({ id }: QuotaKey): Promise<AddedUse> {
    return { count: this.change(id, 1), undo: async () => void this.change(id, -1) };
  }

  async peek({ id }: QuotaKey): Promise<number> {
    return this.counts.get(id) ?? 0;
  }

  private change(id: string, by: number): number {
    const next = (this.counts.get(id) ?? 0) + by;
    this.counts.set(id, next);
    return next;
  }
}

export interface AccessCode {
  limit: number;
  /** Last day the code works (UTC, inclusive), as YYYY-MM-DD. Null for codes that never expire. */
  expiresOn: string | null;
}

export type CodeStatus = "valid" | "expired" | "unknown";

/** Codes that live outside STUDIO_ACCESS_CODES, e.g. Gumroad license keys (spec 035 S3). Throws when it cannot answer. */
export interface CodeBook {
  lookup(code: string, now: Date): Promise<AccessCode | undefined>;
}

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

export interface Reservation {
  allowed: boolean;
  /** What is left after this use. */
  remaining: number;
  /** Gives the use back when nothing was written. Safe to call twice; does nothing after a refusal. */
  release: () => Promise<void>;
}

export interface QuotaPolicy {
  /** The free allowance: per UTC day, or once ever when freePeriod is "lifetime". */
  freeDailyLimit: number;
  /** "daily" (default) resets each UTC day; "lifetime" never resets (spec 035 D1: 3 free rewrites per account). */
  freePeriod?: "daily" | "lifetime";
  accessCodes: Map<string, AccessCode>;
  /** Asked only for codes not in accessCodes. */
  codeBook?: CodeBook;
}

export class QuotaGuard {
  private readonly store: QuotaStore;
  private readonly policy: QuotaPolicy;
  private readonly keys: QuotaKeys;

  constructor(store: QuotaStore, policy: QuotaPolicy, keys: QuotaKeys) {
    this.store = store;
    this.policy = policy;
    this.keys = keys;
  }

  private async find(code: string, now: Date): Promise<AccessCode | undefined> {
    return this.policy.accessCodes.get(code) ?? (await this.policy.codeBook?.lookup(code, now));
  }

  private static statusOf(entry: AccessCode | undefined, now: Date): CodeStatus {
    if (!entry) return "unknown";
    if (entry.expiresOn && now.toISOString().slice(0, 10) > entry.expiresOn) return "expired";
    return "valid";
  }

  private async resolve(ip: string, accessCode: string | undefined, now: Date): Promise<{ key: QuotaKey; limit: number }> {
    const code = accessCode?.trim().toUpperCase();
    const entry = code ? await this.find(code, now) : undefined;
    if (code && entry && QuotaGuard.statusOf(entry, now) === "valid") {
      return { key: this.keys.code(code, entry.expiresOn), limit: entry.limit };
    }
    const key = this.policy.freePeriod === "lifetime" ? this.keys.lifetime(ip) : this.keys.daily(ip, now);
    return { key, limit: this.policy.freeDailyLimit };
  }

  /** Takes one use, or refuses and leaves the count as it was. */
  async reserve(ip: string, accessCode: string | undefined, now: Date = new Date()): Promise<Reservation> {
    const { key, limit } = await this.resolve(ip, accessCode, now);
    const { count, undo } = await this.store.add(key);
    if (count > limit) {
      await undo();
      return { allowed: false, remaining: 0, release: async () => undefined };
    }
    let released = false;
    return {
      allowed: true,
      remaining: limit - count,
      release: async () => {
        if (released) return;
        released = true;
        await undo();
      },
    };
  }

  /** What `reserve` would leave before this use, without taking one (the workspace shows it, spec 036). */
  async remaining(ip: string, accessCode: string | undefined, now: Date = new Date()): Promise<{ remaining: number; limit: number }> {
    const { key, limit } = await this.resolve(ip, accessCode, now);
    const count = await this.store.peek(key);
    return { remaining: Math.max(0, limit - count), limit };
  }

  /** Fixed codes first, then the code book. Throws when the code book cannot answer. */
  async checkCode(accessCode: string | undefined, now: Date = new Date()): Promise<CodeStatus> {
    return (await this.lookupCode(accessCode, now)).status;
  }

  /** checkCode plus the last day the code works (YYYY-MM-DD), null when it never ends or is unknown. */
  async lookupCode(accessCode: string | undefined, now: Date = new Date()): Promise<{ status: CodeStatus; expiresOn: string | null }> {
    const code = accessCode?.trim().toUpperCase();
    const entry = code ? await this.find(code, now) : undefined;
    return { status: QuotaGuard.statusOf(entry, now), expiresOn: entry?.expiresOn ?? null };
  }

  /** Fixed codes only (studio). "expired" once the UTC day after `expiresOn` begins. */
  codeStatus(accessCode: string | undefined, now: Date = new Date()): CodeStatus {
    const entry = accessCode ? this.policy.accessCodes.get(accessCode.toUpperCase()) : undefined;
    if (!entry) return "unknown";
    if (entry.expiresOn && now.toISOString().slice(0, 10) > entry.expiresOn) return "expired";
    return "valid";
  }

  /** Last day a known code works (YYYY-MM-DD), null when it never ends or is unknown. */
  expiresOn(accessCode: string): string | null {
    return this.policy.accessCodes.get(accessCode.toUpperCase())?.expiresOn ?? null;
  }

  /** True only for a code that exists and hasn't expired. */
  isKnownCode(accessCode: string | undefined, now: Date = new Date()): boolean {
    return this.codeStatus(accessCode, now) === "valid";
  }
}
