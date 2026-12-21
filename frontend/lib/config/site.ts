/**
 * Public site configuration, read from NEXT_PUBLIC_* env vars at build time.
 * Nothing here is secret: the UPI ID and contact details are shown to visitors.
 */

export interface SiteConfig {
  url: string;
  name: string;
  /** Short brand line shown next to the wordmark. Spec: docs/brand/01_PLAINSPOKE.md. */
  tagline: string;
  sellerName: string | null;
  supportEmail: string | null;
  sellerLocation: string;
  /** The UPI ID buyers pay to (spec 04 decision 7). Without it, buying falls back to email. */
  upiId: string | null;
  /** Gumroad page for Pro, 30 days: card or UPI, the license key is the code (spec 035 S3). Null hides the button. */
  gumroadProUrl: string | null;
}

function optional(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Only an https link to Gumroad, so a mistyped value never sends buyers elsewhere. */
export function gumroadUrl(value: string | undefined): string | null {
  const raw = optional(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const onGumroad = url.hostname === "gumroad.com" || url.hostname.endsWith(".gumroad.com");
    return url.protocol === "https:" && onGumroad ? url.toString() : null;
  } catch {
    return null;
  }
}

export const siteConfig: SiteConfig = {
  url: optional(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  name: "Plainspoke",
  tagline: "Say it plain.",
  sellerName: optional(process.env.NEXT_PUBLIC_SELLER_NAME),
  supportEmail: optional(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  sellerLocation: optional(process.env.NEXT_PUBLIC_SELLER_LOCATION) ?? "India",
  upiId: optional(process.env.NEXT_PUBLIC_UPI_ID),
  gumroadProUrl: gumroadUrl(process.env.NEXT_PUBLIC_GUMROAD_PRO_URL),
};

/** Text shown wherever a required legal value has not been configured yet. */
export function displayOrMissing(value: string | null, envVar: string): string {
  return value ?? `[not set: ${envVar}]`;
}
