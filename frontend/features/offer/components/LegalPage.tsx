import type { ReactNode } from "react";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { PAGE_HEADING_SIZE, STEP_COLUMN } from "@/features/redpen/styles";

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="theme-paper min-h-dvh bg-background text-foreground">
      <OfferHeader />
      <main className={STEP_COLUMN}>
        <h1 className={`font-display uppercase text-balance ${PAGE_HEADING_SIZE}`}>{title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-10 max-w-3xl space-y-6 leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </main>
      <OfferFooter />
    </div>
  );
}
