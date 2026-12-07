import Link from "next/link";
import { agencyPlan, chargePromise, doneForYou, faqs, freePlan, proPlan } from "@/features/offer/content";
import { PayButton } from "@/features/offer/components/PayButton";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { formatInr, PlanRow, Price } from "@/features/offer/components/PlanRow";
import { ProPurchase } from "@/features/offer/components/ProPurchase";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";
import { headlineFont } from "@/features/roast/fonts";
import { siteConfig } from "@/lib/config/site";

function Pricing() {
  const waitlist = siteConfig.supportEmail
    ? `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(`${siteConfig.name} Agency waitlist`)}`
    : null;

  return (
    <section className="mx-auto max-w-5xl px-6 pb-16 pt-10 sm:pt-16">
      <h1 className={`${headlineFont.className} text-[48px] leading-[0.9] tracking-tight text-foreground sm:text-[72px]`}>
        Post like you, every week.
      </h1>
      <p className="mt-4 max-w-[60ch] text-lg text-muted-foreground">
        Roasts are always free, and so are 3 fixes a day. Pro fixes every post you write and gets it ready for LinkedIn,
        X and Threads. {chargePromise}
      </p>

      <div className="mt-12 border-b border-[var(--hairline)]">
        <PlanRow name={freePlan.name} audience={freePlan.audience} summary={freePlan.summary} includes={freePlan.includes}>
          <Price inr={0} />
          <Link href="/" className={`${OUTLINE_BUTTON} mt-5 w-full`}>
            Fix a post free
          </Link>
        </PlanRow>

        <PlanRow name={proPlan.name} audience={proPlan.audience} summary={proPlan.summary} includes={proPlan.includes}>
          <ProPurchase />
        </PlanRow>

        <PlanRow name={agencyPlan.name} audience={agencyPlan.audience} summary={agencyPlan.summary} includes={agencyPlan.includes}>
          <Price inr={agencyPlan.inr} per="/ month" />
          {waitlist ? (
            <a href={waitlist} className={`${OUTLINE_BUTTON} mt-5 w-full`}>
              Join the waitlist
            </a>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">Waitlist opens soon</p>
          )}
        </PlanRow>

        <PlanRow name={doneForYou.name} summary={doneForYou.summary}>
          <Price inr={doneForYou.priceInr} per="paid once by UPI" />
          <div className="mt-5">
            <PayButton item={doneForYou.item} label={`Pay ₹${formatInr(doneForYou.priceInr)}`} variant="outline" />
          </div>
        </PlanRow>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-12 px-6 pb-20">
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Questions</h2>
      <dl className="mt-6 divide-y divide-[var(--hairline)]">
        {faqs.map((item) => (
          <div key={item.q} className="py-5">
            <dt className="font-semibold">{item.q}</dt>
            <dd className="mt-2 leading-relaxed text-muted-foreground">{item.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PricingPage() {
  return (
    <OfferShell>
      <Pricing />
      <Faq />
    </OfferShell>
  );
}
