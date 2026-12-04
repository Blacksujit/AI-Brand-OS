import type { ReactNode } from "react";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";

interface OfferShellProps {
  children: ReactNode;
  /** Paper look for the whole page. Off for pages that still use the site theme (the Studio). */
  paper?: boolean;
}

/** Header, page content and footer shared by the home, pricing and studio pages. */
export function OfferShell({ children, paper = true }: OfferShellProps) {
  return (
    <div className={`${paper ? "theme-paper " : ""}relative min-h-dvh bg-background text-foreground`}>
      <div className="theme-paper bg-background text-foreground">
        <OfferHeader />
      </div>
      <main className="relative z-10">{children}</main>
      <OfferFooter />
    </div>
  );
}
