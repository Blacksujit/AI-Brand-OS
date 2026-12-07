"use client";

import { useState } from "react";
import { proPlan, type BillingInterval } from "@/features/offer/content";
import { PayButton } from "@/features/offer/components/PayButton";
import { Price } from "@/features/offer/components/PlanRow";

const INTERVALS: ReadonlyArray<{ id: BillingInterval; label: string }> = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly, 2 months free" },
];

/** Pro's price and pay button, with a monthly/yearly switch. The pay link follows the chosen interval. */
export function ProPurchase() {
  const [interval, setInterval] = useState<BillingInterval>("month");
  const price = proPlan.prices[interval];
  const per = interval === "month" ? "/ month" : "/ year";

  return (
    <>
      <Price inr={price.inr} per={`${per}, paid by UPI`} />
      <fieldset className="mt-4 flex border border-foreground">
        <legend className="sr-only">Billing interval</legend>
        {INTERVALS.map((option) => (
          <label
            key={option.id}
            className="relative flex min-h-[44px] flex-auto cursor-pointer items-center justify-center px-3 text-sm font-bold has-[:checked]:bg-foreground has-[:checked]:text-background has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground"
          >
            <input
              type="radio"
              name="billing-interval"
              value={option.id}
              checked={interval === option.id}
              onChange={() => setInterval(option.id)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <div className="mt-5">
        <PayButton item={price.item} label={`Get Pro ${per}`} />
      </div>
    </>
  );
}
