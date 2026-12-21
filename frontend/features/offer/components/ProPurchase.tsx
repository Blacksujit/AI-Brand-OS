import { proPlan } from "@/features/offer/content";
import { PayButton } from "@/features/offer/components/PayButton";
import { Price } from "@/features/offer/components/PlanRow";
import { siteConfig } from "@/lib/config/site";

/** Pro's price and pay button: one 30-day payment, no interval to pick (spec 018 R5). */
export function ProPurchase() {
  return (
    <>
      <Price inr={proPlan.price.inr} per={siteConfig.gumroadProUrl ? "for 30 days, by card or UPI" : "for 30 days, paid by UPI"} />
      <div className="mt-5">
        <PayButton item={proPlan.price.item} label="Get Pro for 30 days" />
      </div>
    </>
  );
}
