import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/features/ui/Button";
import { faqs, howItWorks, products } from "@/features/offer/content";
import { CheckoutButton } from "@/features/offer/components/CheckoutButton";
import { OfferFooter } from "@/features/offer/components/OfferFooter";
import { OfferHeader } from "@/features/offer/components/OfferHeader";
import { Studio } from "@/features/studio/components/Studio";

const SLOP_SOURCE = "https://fortune.com/2026/10/06/ai-slop-marketing-ghostwriter-copy/";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

function Hero() {
  return (
    <section className="mx-auto max-w-3xl px-6 pb-20 pt-16 text-center sm:pt-24">
      <p className="mb-6 inline-block rounded-full border border-orange-500/30 px-3 py-1 font-mono text-xs uppercase tracking-widest text-orange-600">
        For developers and founders who ship
      </p>
      <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
        You shipped it. Now post about it
        <span className="block text-muted-foreground">without sounding like ChatGPT.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
        Paste a few of your old posts and what you just shipped. In about 15 seconds you get a LinkedIn post and two X
        posts written the way you write, plus a score for how AI-generic they sound.
      </p>
      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button size="lg" className="rounded-[20px] px-8 font-semibold" asChild>
          <a href="#studio">
            Try it free <ArrowRight className="ml-2 h-4 w-4" />
          </a>
        </Button>
        <Button variant="outline" size="lg" className="rounded-[20px] px-8 font-semibold" asChild>
          <a href="#pricing">From ₹299 / $5</a>
        </Button>
      </div>
    </section>
  );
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
      <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Pay once. No subscription.</h2>
      <p className="mt-3 text-center text-muted-foreground">
        One generation = 3 posts. Pay in INR (UPI accepted) or USD. Packs never expire.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {products.map((product) => (
          <article
            key={product.id}
            className={`flex flex-col rounded-2xl border bg-card p-8 ${
              product.featured ? "border-orange-500/50 shadow-[0_0_40px_-20px_#CF4500]" : "border-border/10"
            }`}
          >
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
      <OfferHeader />
      <main className="relative z-10">
        <Hero />
        <Studio />
        <Problem />
        <HowItWorks />
        <Pricing />
        <Faq />
      </main>
      <OfferFooter />
    </div>
  );
}
