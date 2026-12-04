/**
 * Public site configuration, read from NEXT_PUBLIC_* env vars at build time.
 * Nothing here is secret: checkout links and contact details are shown to visitors.
 */

export interface SiteConfig {
  url: string;
  name: string;
  sellerName: string | null;
  supportEmail: string | null;
  sellerLocation: string;
  checkout: {
    packUsd: string | null;
    packInr: string | null;
    voicePackUsd: string | null;
    voicePackInr: string | null;
  };
}

function optional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export const siteConfig: SiteConfig = {
  url: optional(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  name: "BrandOS",
  sellerName: optional(process.env.NEXT_PUBLIC_SELLER_NAME),
  supportEmail: optional(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  sellerLocation: optional(process.env.NEXT_PUBLIC_SELLER_LOCATION) ?? "India",
  checkout: {
    packUsd: optional(process.env.NEXT_PUBLIC_CHECKOUT_PACK_USD),
    packInr: optional(process.env.NEXT_PUBLIC_CHECKOUT_PACK_INR),
    voicePackUsd: optional(process.env.NEXT_PUBLIC_CHECKOUT_VOICE_PACK_USD),
    voicePackInr: optional(process.env.NEXT_PUBLIC_CHECKOUT_VOICE_PACK_INR),
  },
};

/** Text shown wherever a required legal value has not been configured yet. */
export function displayOrMissing(value: string | null, envVar: string): string {
  return value ?? `[not set: ${envVar}]`;
}
