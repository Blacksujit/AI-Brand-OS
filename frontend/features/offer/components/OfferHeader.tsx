import Link from "next/link";
import { siteConfig } from "@/lib/config/site";

export function OfferHeader() {
  return (
    <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
      <Link href="/" className="text-lg font-bold tracking-tight">
        {siteConfig.name}
      </Link>
      <nav className="flex items-center gap-6 text-sm text-muted-foreground">
        <Link href="/#roast" className="hover:text-foreground">
          Roast a post
        </Link>
        <Link href="/#studio" className="hover:text-foreground">
          Write posts
        </Link>
        <Link href="/#pricing" className="hover:text-foreground">
          Pricing
        </Link>
        <Link href="/#faq" className="hidden hover:text-foreground sm:inline">
          FAQ
        </Link>
      </nav>
    </header>
  );
}
