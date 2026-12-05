/**
 * Public site configuration, read from NEXT_PUBLIC_* env vars at build time.
 * Nothing here is secret: checkout links and contact details are shown to visitors.
 */

/** Pro links are Dodo subscription checkouts (one per interval; Dodo shows INR or USD by location). */
export type CheckoutKey = "proMonth" | "proYear" | "dfyUsd" | "dfyInr";

export interface SiteConfig {
  url: string;
  name: string;
  /** Short brand line shown next to the wordmark. Spec: docs/brand/01_PLAINSPOKE.md. */
  tagline: string;
  sellerName: string | null;
  supportEmail: string | null;
  sellerLocation: string;
  checkout: Record<CheckoutKey, string | null>;
}

function optional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export const siteConfig: SiteConfig = {
  url: optional(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  name: "Plainspoke",
  tagline: "Say it plain.",
  sellerName: optional(process.env.NEXT_PUBLIC_SELLER_NAME),
  supportEmail: optional(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  sellerLocation: optional(process.env.NEXT_PUBLIC_SELLER_LOCATION) ?? "India",
  checkout: {
    proMonth: optional(process.env.NEXT_PUBLIC_CHECKOUT_PRO_MONTH),
    proYear: optional(process.env.NEXT_PUBLIC_CHECKOUT_PRO_YEAR),
    dfyUsd: optional(process.env.NEXT_PUBLIC_CHECKOUT_DFY_USD),
    dfyInr: optional(process.env.NEXT_PUBLIC_CHECKOUT_DFY_INR),
  },
};

/** Text shown wherever a required legal value has not been configured yet. */
export function displayOrMissing(value: string | null, envVar: string): string {
  return value ?? `[not set: ${envVar}]`;
}
