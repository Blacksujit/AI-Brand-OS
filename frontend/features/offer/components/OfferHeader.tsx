import Link from "next/link";
import { siteConfig } from "@/lib/config/site";
import { HeaderAccountLink } from "@/features/auth/components/HeaderAccountLink";

export function OfferHeader() {
  return (
    <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
      <Link href="/" className="flex min-h-[44px] items-center gap-3">
        <span className="font-hand inline-block -rotate-2 text-[26px] font-bold leading-none">{siteConfig.name}</span>
        <span className="hidden text-sm text-muted-foreground sm:inline">{siteConfig.tagline}</span>
      </Link>
      <nav className="flex items-center gap-6 text-[15px] font-semibold text-foreground">
        <Link href="/waitlist" className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline">
          Waitlist
        </Link>
        <Link href="/pricing" className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline">
          Pricing
        </Link>
        <HeaderAccountLink />
      </nav>
    </header>
  );
}
