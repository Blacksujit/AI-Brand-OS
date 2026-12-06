import Link from "next/link";
import { siteConfig } from "@/lib/config/site";

export function OfferHeader() {
  return (
    <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
      <Link href="/" className="flex items-baseline gap-3">
        <span className="text-lg font-bold tracking-tight">{siteConfig.name}</span>
        <span className="hidden text-sm text-muted-foreground sm:inline">{siteConfig.tagline}</span>
      </Link>
      <nav className="flex items-center gap-6 text-sm text-muted-foreground">
        <Link href="/brief" className="hover:text-foreground">
          Monday brief
        </Link>
        <Link href="/pricing" className="hover:text-foreground">
          Pricing
        </Link>
      </nav>
    </header>
  );
}
