import Link from "next/link";
import { agencyPlan, doneForYou, faqs, freePlan, type Plan } from "@/features/offer/content";
import { CheckoutButton } from "@/features/offer/components/CheckoutButton";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { ProPlanCard } from "@/features/offer/components/ProPlanCard";
import { headlineFont } from "@/features/roast/fonts";
import { siteConfig } from "@/lib/config/site";

const CARD = "flex flex-col border border-foreground p-7";
const CTA = "inline-flex w-full items-center justify-center rounded-[4px] border border-foreground px-7 py-3 font-bold";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

function Includes({ plan }: { plan: Plan }) {
  return (
    <ul className="mt-6 flex-1 list-disc space-y-2 pl-5">
      {plan.includes.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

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
        X and Threads. Cancel anytime.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <article className={CARD}>
          <p className="text-sm text-muted-foreground">{freePlan.audience}</p>
          <h2 className="mt-2 text-xl font-bold">{freePlan.name}</h2>
          <p className="mt-4 text-4xl font-bold">₹0</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{freePlan.summary}</p>
          <Includes plan={freePlan} />
          <Link href="/" className={`${CTA} mt-8`}>
            Fix a post free
          </Link>
        </article>

        <ProPlanCard />

        <article className={`${CARD} border-dashed`}>
          <p className="text-sm text-muted-foreground">{agencyPlan.audience}</p>
          <h2 className="mt-2 text-xl font-bold">{agencyPlan.name}</h2>
          <p className="mt-4">
            <span className="text-4xl font-bold">₹{formatInr(agencyPlan.inr)}</span>
            <span className="ml-2 text-muted-foreground">or ${agencyPlan.usd} / month</span>
          </p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{agencyPlan.summary}</p>
          <Includes plan={agencyPlan} />
          {waitlist ? (
            <a href={waitlist} className={`${CTA} mt-8`}>
              Join the waitlist
            </a>
          ) : (
            <span className={`${CTA} mt-8 opacity-60`}>Waitlist opens soon</span>
          )}
        </article>
      </div>

      <div className="mt-10 flex flex-col gap-4 border-t border-[var(--paper-rule)] pt-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-bold">{doneForYou.name}</h2>
          <p className="text-muted-foreground">
            {doneForYou.summary} ₹{formatInr(doneForYou.priceInr)} or ${doneForYou.priceUsd}, paid once.
          </p>
        </div>
        <div className="grid shrink-0 gap-2 sm:grid-cols-2">
          <CheckoutButton checkoutKey={doneForYou.checkoutInr} label={`Pay ₹${formatInr(doneForYou.priceInr)}`} productName={doneForYou.name} variant="outline" />
          <CheckoutButton checkoutKey={doneForYou.checkoutUsd} label={`Pay $${doneForYou.priceUsd}`} productName={doneForYou.name} variant="outline" />
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-12 px-6 pb-20">
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Questions</h2>
      <dl className="mt-6 divide-y divide-[var(--paper-rule)]">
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
