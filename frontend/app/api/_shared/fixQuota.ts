import { MemoryQuotaStore, parseAccessCodes, QuotaGuard } from "@/lib/studio/quota";

const DEFAULT_FREE_DAILY = 3;

// On globalThis because Next can load this module once per route, and a fix and a brief must draw on one allowance
// (spec 004 ADR-004). Still per server instance: see MemoryQuotaStore.
const shared = globalThis as typeof globalThis & { plainspokeFixStore?: MemoryQuotaStore };
shared.plainspokeFixStore ??= new MemoryQuotaStore();

/**
 * Pro subscriptions and done-for-you orders issue access codes (STUDIO_ACCESS_CODES) that raise the limit;
 * a Pro code carries an expiry date (spec 04 Phase A). Accounts replace codes in Phase B.
 */
export const fixQuota = new QuotaGuard(shared.plainspokeFixStore, {
  freeDailyLimit: Number(process.env.FIX_FREE_DAILY) || DEFAULT_FREE_DAILY,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});
