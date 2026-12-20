import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { parseAccessCodes } from "@/lib/studio/quota";

const DEFAULT_FREE_TOTAL = 3;

/** Free rewrites per signed-in account, ever (spec 035 D1). */
export const FREE_REWRITES = Number(process.env.FIX_FREE_TOTAL) || DEFAULT_FREE_TOTAL;

/**
 * One allowance for rewrites and Monday briefs. Pro subscriptions and done-for-you orders issue access codes
 * (STUDIO_ACCESS_CODES) that raise the limit; a Pro code carries an expiry date (spec 04 Phase A).
 * Without a code the subject is a signed-in account and the free count never resets.
 */
export const fixQuota = createQuotaGuard("fix", {
  freeDailyLimit: FREE_REWRITES,
  freePeriod: "lifetime",
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
});
