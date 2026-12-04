import { Check } from "lucide-react";
import { faqs, howItWorks, products } from "@/features/offer/content";
import { CheckoutButton } from "@/features/offer/components/CheckoutButton";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { Funnel } from "@/features/funnel/Funnel";

const SLOP_SOURCE = "https://fortune.com/2026/10/06/ai-slop-marketing-ghostwriter-copy/";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

function Problem() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">People can tell when a post was written by AI.</h2>
      <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted-foreground">
        <p>
          In July 2026 LinkedIn added a &quot;seems like AI slop&quot; button for readers (
          <a href={SLOP_SOURCE} className="underline underline-offset-4 hover:text-foreground" rel="noopener">
            via Fortune
          </a>
          ). Generic AI posts get scrolled past, and they cost you credibility with the developers you want to reach.
        </p>
        <p>
          Writing it yourself is the honest option, but you&apos;re busy shipping. And the tools built for marketers
          don&apos;t understand your code, your users, or how you talk.
        </p>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-5xl scroll-mt-12 px-6 py-16">
      <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">How it works</h2>
      <ol className="mt-10 grid gap-6 sm:grid-cols-3">
        {howItWorks.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-border/10 bg-card p-6">
            <span className="font-mono text-sm text-orange-600">0{index + 1}</span>
            <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-5xl scroll-mt-12 px-6 py-16">
      <p className="text-center font-mono text-xs uppercase tracking-widest text-orange-600">Slop detox packs</p>
      <h2 className="mt-3 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
        Start at ₹299. Pay once, keep it forever.
      </h2>
      <p className="mt-3 text-center text-muted-foreground">
        One generation = 3 posts in your voice. No subscription, packs never expire. Pay in INR (UPI accepted) or USD.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {products.map((product) => (
          <article
            key={product.id}
            className={`relative flex flex-col rounded-2xl border-2 border-foreground bg-card p-8 transition hover:-translate-y-1 ${
              product.featured ? "shadow-[6px_6px_0_0_#F97316]" : "shadow-[6px_6px_0_0_#141413]"
            }`}
          >
            {product.featured && (
              <span className="absolute -top-4 right-6 rotate-3 rounded-full bg-orange-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#141413]">
                Best value
              </span>
            )}
            <p className="text-sm text-muted-foreground">{product.audience}</p>
            <h3 className="mt-2 text-xl font-bold">{product.name}</h3>
            <p className="mt-4">
              <span className="text-4xl font-bold">₹{formatInr(product.priceInr)}</span>
              <span className="ml-2 text-muted-foreground">or ${product.priceUsd}</span>
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">{product.summary}</p>
            <ul className="mt-6 flex-1 space-y-2">
              {product.includes.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 grid gap-3">
              <CheckoutButton
                checkoutKey={product.checkoutInr}
                label={`Pay ₹${formatInr(product.priceInr)} (UPI / India)`}
                productName={product.name}
                variant={product.featured ? "default" : "outline"}
              />
              <CheckoutButton
                checkoutKey={product.checkoutUsd}
                label={`Pay $${product.priceUsd} (card, outside India)`}
                productName={product.name}
                variant="outline"
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-12 px-6 py-16">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Questions</h2>
      <dl className="mt-8 divide-y divide-border/10">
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

export function OfferPage() {
  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <div className="theme-paper bg-background text-foreground">
        <OfferHeader />
      </div>
      <main className="relative z-10">
        <Funnel />
        <Problem />
        <HowItWorks />
        <Pricing />
        <Faq />
      </main>
      <OfferFooter />
    </div>
  );
}
