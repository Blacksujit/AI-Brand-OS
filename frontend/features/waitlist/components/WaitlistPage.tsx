import { OfferShell } from "@/features/offer/components/OfferShell";
import { SampleCard } from "@/features/sample/components/SampleCard";
import { WaitlistDemo } from "@/features/waitlist/components/WaitlistDemo";
import { SkipTheLine } from "@/features/waitlist/components/SkipTheLine";
import { WaitlistForm } from "@/features/waitlist/components/WaitlistForm";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";
import { STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";

export function WaitlistPage() {
  return (
    <OfferShell>
      <div className={STEP_COLUMN}>
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <h1 className={`font-display ${STEP_HEADING} text-[48px] leading-[0.94] tracking-tight sm:text-[72px]`}>{copy.title}</h1>
            <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub}</p>
          </div>
          <SampleCard pasteTargetId="waitlist-demo-post" />
        </div>
        <WaitlistDemo />
        <WaitlistForm />
        <SkipTheLine />
      </div>
    </OfferShell>
  );
}
