import Link from "next/link";
import { JOURNEY_COLUMN } from "@/features/layout/styles";
import { siteConfig } from "@/lib/config/site";

const links: { href: string; label: string }[] = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/refund", label: "Cancellation" },
  { href: "/contact", label: "Contact" },
];

export function OfferFooter() {
  return (
    <footer className="relative z-10 border-t border-border/10">
      <div className={`${JOURNEY_COLUMN} flex flex-col gap-4 py-8 text-base text-muted-foreground desk:flex-row desk:items-center desk:justify-between`}>
        <p>
          © {new Date().getFullYear()} {siteConfig.sellerName ?? siteConfig.name}. Made in {siteConfig.sellerLocation}.
        </p>
        <nav className="flex flex-wrap gap-x-4">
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
