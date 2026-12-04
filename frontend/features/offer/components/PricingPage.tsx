import { faqs, products } from "@/features/offer/content";
import { CheckoutButton } from "@/features/offer/components/CheckoutButton";
import { OfferShell } from "@/features/offer/components/OfferShell";
import { headlineFont, penFont } from "@/features/roast/fonts";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

function Pricing() {
  return (
    <section className="mx-auto max-w-5xl px-6 pb-16 pt-10 sm:pt-16">
      <h1 className={`${headlineFont.className} text-[48px] leading-[0.9] tracking-tight text-foreground sm:text-[72px]`}>
        Pay once. Fix posts whenever.
      </h1>
      <p className="mt-4 max-w-[60ch] text-lg text-muted-foreground">
        Roasts are always free, and so are 3 fixes a day. A pack gives you more. No subscription, packs never expire.
        Pay in INR (UPI accepted) or USD.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {products.map((product) => (
          <article
            key={product.id}
            className="relative flex flex-col border border-foreground bg-[var(--paper-sheet)] p-7 shadow-[2px_2px_0_0_hsl(var(--foreground))]"
          >
            {product.featured && (
              <span
                className={`${penFont.className} absolute -top-5 right-5 -rotate-3 text-[28px] leading-none text-[var(--pen-red)]`}
              >
                best value
              </span>
            )}
            <p className="text-sm text-muted-foreground">{product.audience}</p>
            <h2 className="mt-2 text-xl font-bold">{product.name}</h2>
            <p className="mt-4">
              <span className="text-4xl font-bold">₹{formatInr(product.priceInr)}</span>
              <span className="ml-2 text-muted-foreground">or ${product.priceUsd}</span>
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">{product.summary}</p>
            <ul className="mt-6 flex-1 list-disc space-y-2 pl-5">
              {product.includes.map((item) => (
                <li key={item}>{item}</li>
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
