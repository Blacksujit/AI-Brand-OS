import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { parseAccessCodes } from "@/lib/studio/quota";

const DEFAULT_FREE_DAILY = 3;

/**
 * One allowance for rewrites and Monday briefs. Pro subscriptions and done-for-you orders issue access codes
 * (STUDIO_ACCESS_CODES) that raise the limit; a Pro code carries an expiry date (spec 04 Phase A).
 * Accounts replace codes in Phase B.
 */
export const fixQuota = createQuotaGuard("fix", {
  freeDailyLimit: Number(process.env.FIX_FREE_DAILY) || DEFAULT_FREE_DAILY,
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});
