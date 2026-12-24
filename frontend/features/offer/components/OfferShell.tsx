import type { ReactNode } from "react";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import type { HeaderPlace } from "@/features/auth/headerItems";

interface OfferShellProps {
  children: ReactNode;
  /** Paper look for the whole page. Off for pages that still use the site theme (the Studio). */
  paper?: boolean;
  /** "landing" keeps the header to Pricing and Sign in. "journey" is for JourneyScreen: a 60px header with tabs, no footer. */
  place?: HeaderPlace;
}

/** Header, page content and footer shared by the home, pricing and studio pages. */
export function OfferShell({ children, paper = true, place = "app" }: OfferShellProps) {
  return (
    <div className={`${paper ? "theme-paper " : ""}group/shell relative min-h-dvh bg-background text-foreground`}>
      <div className={`theme-paper bg-background text-foreground ${place === "journey" ? "border-b border-[var(--hairline)]" : place === "landing" ? "border-[var(--hairline)] group-has-[.journey]/shell:border-b" : ""}`}>
        <OfferHeader place={place} />
      </div>
      {/* The bird flies in from past the right edge; that must not widen the page. */}
      <main className="relative z-10 overflow-x-clip">{children}</main>
      {place === "landing" ? (
        // The landing page runs the steps in place: a journey screen there gets the journey header and no footer.
        <div className="group-has-[.journey]/shell:hidden">
          <OfferFooter />
        </div>
      ) : (
        place !== "journey" && <OfferFooter />
      )}
    </div>
  );
}
