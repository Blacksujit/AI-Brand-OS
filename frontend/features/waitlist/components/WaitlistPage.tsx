import { OfferShell } from "@/features/offer/components/OfferShell";
import { SampleCard } from "@/features/sample/components/SampleCard";
import { SkipTheLine } from "@/features/waitlist/components/SkipTheLine";
import { WaitlistForm } from "@/features/waitlist/components/WaitlistForm";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";
import { PAGE_HEADING_SIZE, STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";

export function WaitlistPage() {
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <div className="grid items-center gap-12 desk:grid-cols-[minmax(0,752fr)_minmax(0,400fr)]">
          <div>
            <h1 className={`font-display ${STEP_HEADING} ${PAGE_HEADING_SIZE}`}>{copy.title}</h1>
            <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub}</p>
          </div>
          <SampleCard />
        </div>
        <WaitlistForm />
        <SkipTheLine />
      </div>
    </OfferShell>
  );
}
