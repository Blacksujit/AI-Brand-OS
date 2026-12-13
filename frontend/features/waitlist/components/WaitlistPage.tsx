import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { WaitlistDemo } from "@/features/waitlist/components/WaitlistDemo";
import { SkipTheLine } from "@/features/waitlist/components/SkipTheLine";
import { WaitlistForm } from "@/features/waitlist/components/WaitlistForm";
import { WAITLIST_PAGE_COPY as copy } from "@/features/waitlist/copy";
import { STEP_COLUMN, STEP_HEADING } from "@/features/redpen/styles";
import { headlineFont } from "@/features/roast/fonts";

export function WaitlistPage() {
  return (
    <>
      <OfferHeader />
      <main className={STEP_COLUMN}>
        <h1 className={`${headlineFont.className} ${STEP_HEADING} text-[54px] leading-[0.92] tracking-tight sm:text-[72px]`}>{copy.title}</h1>
        <p className="mt-6 max-w-[48ch] text-lg text-muted-foreground">{copy.sub}</p>
        <WaitlistDemo />
        <WaitlistForm />
        <SkipTheLine />
      </main>
    </>
  );
}
