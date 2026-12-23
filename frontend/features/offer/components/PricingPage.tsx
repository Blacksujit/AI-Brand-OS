import { FREE_REWRITES } from "@/lib/fix/freeRewrites";
import Link from "next/link";
import { chargePromise, faqs, foundingSeat, freePlan, isSoldOut, proPlan, seatsLine } from "@/features/offer/content";
import { PayButton } from "@/features/offer/components/PayButton";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { formatInr, PlanRow, Price } from "@/features/offer/components/PlanRow";
import { ProPurchase } from "@/features/offer/components/ProPurchase";
import { OUTLINE_BUTTON, PAGE_HEADING_SIZE, TEXT_BUTTON } from "@/features/redpen/styles";

function Pricing() {
  return (
    <section className="mx-auto max-w-5xl px-6 pb-16 pt-10 sm:pt-16">
      <h1 className={`font-display uppercase text-foreground ${PAGE_HEADING_SIZE}`}>
        Post like you, every week.
      </h1>
      <p className="mt-4 max-w-[60ch] text-lg text-muted-foreground">
        Marking a draft is always free, and so are your first {FREE_REWRITES} posts. Pro gives you {proPlan.periodFixes} posts in 30
        days, each ready for LinkedIn, X and Threads. {chargePromise}
      </p>

      <div className="mt-12 border-b border-[var(--hairline)]">
        <PlanRow name={freePlan.name} audience={freePlan.audience} summary={freePlan.summary} includes={freePlan.includes}>
          <Price inr={0} />
          <Link href="/" className={`${OUTLINE_BUTTON} mt-5 w-full`}>
            Write a post free
          </Link>
        </PlanRow>

        <PlanRow featured name={proPlan.name} audience={proPlan.audience} summary={proPlan.summary} includes={proPlan.includes}>
          <ProPurchase />
        </PlanRow>

        <PlanRow name="Founding seat" summary={foundingSeat.summary}>
          <Price inr={foundingSeat.priceInr} per="for 12 months, paid by UPI" />
          <p className="mt-2 text-sm font-bold">{seatsLine()}</p>
          {isSoldOut(foundingSeat.item) ? null : (
            <div className="mt-5">
              <PayButton item={foundingSeat.item} label={`Pay ₹${formatInr(foundingSeat.priceInr)}`} variant="outline" />
            </div>
          )}
        </PlanRow>

      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-5xl scroll-mt-12 px-6 pb-20">
      <h2 className="font-display text-3xl uppercase sm:text-4xl">Questions</h2>
      <dl className="mt-6 max-w-3xl divide-y divide-[var(--hairline)]">
        {faqs.map((item) => (
          <div key={item.q} className="py-5">
            <dt className="font-semibold">{item.q}</dt>
            <dd className="mt-2 leading-relaxed text-muted-foreground">
              {item.a}
              {item.link && (
                <div className="mt-2">
                  <Link href={item.link.href} className={TEXT_BUTTON}>
                    {item.link.label}
                  </Link>
                </div>
              )}
            </dd>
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
