import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config/site";

/** Public pages only: pages marked noindex (account, write, pay...) stay out. */
const PUBLIC_PATHS = ["/", "/try", "/pricing", "/contact", "/legal/privacy", "/legal/terms", "/legal/refund"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: new URL(path, siteConfig.url).toString() }));
}
