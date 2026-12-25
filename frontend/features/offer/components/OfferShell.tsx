import type { ReactNode } from "react";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { SignedInTabBar } from "@/features/layout/components/TabBar";
import type { HeaderPlace } from "@/features/auth/headerItems";

interface OfferShellProps {
  children: ReactNode;
  /** Paper look for the whole page. Off for pages that still use the site theme (the Studio). */
  paper?: boolean;
  /** "landing" keeps the header to Pricing and Sign in. "journey" is for JourneyScreen: the tabs in the header, no footer. */
  place?: HeaderPlace;
}

/** Header, page content and footer shared by the home, pricing and studio pages. */
export function OfferShell({ children, paper = true, place = "app" }: OfferShellProps) {
  return (
    <div className={`${paper ? "theme-paper " : ""}group/shell relative flex min-h-dvh flex-col bg-background text-foreground`}>
      <div className={"theme-paper border-b border-[var(--hairline)] bg-background text-foreground"}>
        <OfferHeader place={place} />
      </div>
      {/* The bird flies in from past the right edge; that must not widen the page. */}
      <main className="relative z-10 flex-1 overflow-x-clip">{children}</main>
      {place === "landing" ? (
        // The landing page runs the steps in place: a journey screen there gets no footer.
        <div className="group-has-[.journey]/shell:hidden">
          <OfferFooter />
        </div>
      ) : (
        place !== "journey" && (
          <>
            <OfferFooter />
            {paper && <SignedInTabBar />}
          </>
        )
      )}
    </div>
  );
}
