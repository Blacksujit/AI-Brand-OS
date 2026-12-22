import Link from "next/link";
import { siteConfig } from "@/lib/config/site";
import { HeaderNav } from "@/features/auth/components/HeaderNav";
import type { HeaderPlace } from "@/features/auth/headerItems";

export function OfferHeader({ place = "app" }: { place?: HeaderPlace }) {
  // Above <main> (z-10): the account menu hangs over the page, and the page must not cover it or take its clicks.
  return (
    <header className="relative z-20 mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
      <Link href="/" className="flex min-h-[44px] items-center gap-3">
        <span className="font-hand inline-block -rotate-2 text-[26px] font-bold leading-none">{siteConfig.name}</span>
        <span className="hidden text-sm text-muted-foreground sm:inline">{siteConfig.tagline}</span>
      </Link>
      <HeaderNav showWaitlist={process.env.WAITLIST_ONLY === "true"} place={place} />
    </header>
  );
}
