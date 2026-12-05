"use client";

import { useState } from "react";
import { proPlan, type BillingInterval } from "@/features/offer/content";
import { CheckoutButton } from "@/features/offer/components/CheckoutButton";
import { penFont } from "@/features/roast/fonts";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

const INTERVALS: ReadonlyArray<{ id: BillingInterval; label: string }> = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly, 2 months free" },
];

/** The Pro plan with a monthly/yearly switch. The checkout link follows the chosen interval. */
export function ProPlanCard() {
  const [interval, setInterval] = useState<BillingInterval>("month");
  const price = proPlan.prices[interval];
  const per = interval === "month" ? "/ month" : "/ year";

  return (
    <article className="relative flex flex-col border-2 border-foreground bg-[var(--paper-sheet)] p-7 shadow-[3px_3px_0_0_hsl(var(--foreground))]">
      <span className={`${penFont.className} absolute -top-5 right-5 -rotate-3 text-[28px] leading-none text-[var(--pen-red)]`}>
        most pick this
      </span>
      <p className="text-sm text-muted-foreground">{proPlan.audience}</p>
      <h2 className="mt-2 text-xl font-bold">{proPlan.name}</h2>

      <div role="radiogroup" aria-label="Billing interval" className="mt-4 inline-flex w-fit border border-foreground">
        {INTERVALS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={interval === option.id}
            onClick={() => setInterval(option.id)}
            className={`px-3 py-1.5 text-sm font-bold ${interval === option.id ? "bg-foreground text-background" : "text-foreground"}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="mt-4">
        <span className="text-4xl font-bold">₹{formatInr(price.inr)}</span>
        <span className="ml-2 text-muted-foreground">
          or ${price.usd} {per}
        </span>
      </p>
      <p className="mt-4 leading-relaxed text-muted-foreground">{proPlan.summary}</p>
      <ul className="mt-6 flex-1 list-disc space-y-2 pl-5">
        {proPlan.includes.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className="mt-8">
        <CheckoutButton checkoutKey={price.checkout} label={`Get Pro ${per}`} productName={`Pro (${interval}ly)`} />
      </div>
    </article>
  );
}
