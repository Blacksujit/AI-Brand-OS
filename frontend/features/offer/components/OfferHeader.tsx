import { siteConfig } from "@/lib/config/site";
import { BrandLink } from "@/features/auth/components/BrandLink";
import { HeaderNav } from "@/features/auth/components/HeaderNav";
import type { HeaderPlace } from "@/features/auth/headerItems";

/** The landing page's header turns into the journey one while a journey screen is open below it (OfferShell). */
const LANDING_ROW =
  "max-w-5xl py-4 group-has-[.journey]/shell:h-[60px] group-has-[.journey]/shell:max-w-[608px] group-has-[.journey]/shell:py-0 desk:group-has-[.journey]/shell:max-w-[1248px]";

export function OfferHeader({ place = "app" }: { place?: HeaderPlace }) {
  const journey = place === "journey";
  // Above <main> (z-10): the account menu hangs over the page, and the page must not cover it or take its clicks.
  return (
    <header className="relative z-20">
      <div className={`mx-auto flex items-center justify-between px-6 ${journey ? "h-[60px] max-w-[608px] desk:max-w-[1248px]" : place === "landing" ? LANDING_ROW : "max-w-5xl py-4"}`}>
      <BrandLink>
        <span className={`font-hand inline-block -rotate-2 text-[26px] font-bold leading-none ${journey ? "desk:text-[30px]" : ""}`}>{siteConfig.name}</span>
        {!journey && <span className="hidden text-sm text-muted-foreground sm:inline group-has-[.journey]/shell:hidden">{siteConfig.tagline}</span>}
      </BrandLink>
      <HeaderNav showWaitlist={process.env.WAITLIST_ONLY === "true"} place={place} />
      </div>
    </header>
  );
}
