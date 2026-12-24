import { siteConfig } from "@/lib/config/site";
import { BrandLink } from "@/features/auth/components/BrandLink";
import { HeaderNav } from "@/features/auth/components/HeaderNav";
import { JOURNEY_COLUMN } from "@/features/layout/styles";
import type { HeaderPlace } from "@/features/auth/headerItems";

/** The same on every page (DESIGN.md "Layout"): 60px, on the shared column. Only the links differ. */
export function OfferHeader({ place = "app" }: { place?: HeaderPlace }) {
  // Above <main> (z-10): the account menu hangs over the page, and the page must not cover it or take its clicks.
  return (
    <header className="relative z-20">
      <div className={`${JOURNEY_COLUMN} flex h-[60px] items-center justify-between`}>
      <BrandLink>
        <span className="font-hand inline-block -rotate-2 text-[26px] font-bold leading-none desk:text-[30px]">{siteConfig.name}</span>
      </BrandLink>
      <HeaderNav showWaitlist={process.env.WAITLIST_ONLY === "true"} place={place} />
      </div>
    </header>
  );
}
