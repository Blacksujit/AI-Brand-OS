import Link from "next/link";
import { siteConfig } from "@/lib/config/site";

const links: { href: string; label: string }[] = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/refund", label: "Cancellation" },
  { href: "/contact", label: "Contact" },
];

export function OfferFooter() {
  return (
    <footer className="relative z-10 border-t border-[var(--hairline)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {siteConfig.sellerName ?? siteConfig.name}. Made in {siteConfig.sellerLocation}.
        </p>
        <nav className="flex flex-wrap gap-x-5">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-[44px] items-center hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
