import { createQuotaGuard } from "@/app/api/_shared/quotaStore";
import { parseAccessCodes } from "@/lib/studio/quota";
import { FREE_REWRITES } from "@/lib/fix/freeRewrites";
import { GumroadCodeBook, parseGumroadProducts } from "@/lib/access/gumroad";

export { FREE_REWRITES };

/**
 * One allowance for rewrites and Monday briefs. Pro subscriptions and done-for-you orders issue access codes
 * (STUDIO_ACCESS_CODES) that raise the limit; a Pro code carries an expiry date (spec 04 Phase A).
 * Without a code the subject is a signed-in account and the free count never resets.
 */
export const fixQuota = createQuotaGuard("fix", {
  freeDailyLimit: FREE_REWRITES,
  freePeriod: "lifetime",
  accessCodes: parseAccessCodes(process.env.STUDIO_ACCESS_CODES),
  // A Gumroad license key is a Pro code too (spec 035 S3). GUMROAD_PRO_PRODUCTS unset: only fixed codes work.
  codeBook: new GumroadCodeBook({
    fetch: (input, init) => fetch(input, init),
    products: parseGumroadProducts(process.env.GUMROAD_PRO_PRODUCTS),
    now: Date.now,
    timeoutMs: 4000,
  }),
});
