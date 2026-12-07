import type { ReactNode } from "react";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="theme-paper min-h-dvh bg-background text-foreground">
      <OfferHeader />
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-10 space-y-6 leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </main>
      <OfferFooter />
    </div>
  );
}
