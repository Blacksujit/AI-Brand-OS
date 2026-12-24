import type { ReactNode } from "react";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { PAGE_HEADING_SIZE, STEP_COLUMN } from "@/features/redpen/styles";

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <h1 className={`font-display uppercase text-balance ${PAGE_HEADING_SIZE}`}>{title}</h1>
        <p className="mt-4 text-base text-muted-foreground">Last updated {updated}</p>
        <div className="mt-8 max-w-[752px] space-y-6 leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-4 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </div>
    </OfferShell>
  );
}
