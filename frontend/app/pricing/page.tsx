import type { Metadata } from "next";
import { formatInr } from "@/features/offer/components/PlanRow";
import { PricingPage } from "@/features/offer/components/PricingPage";
import { proPlan } from "@/features/offer/content";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Roasts are free. Pro: every post fixed and ready for LinkedIn, X and Threads, ₹${formatInr(proPlan.prices.month.inr)} a month.`,
};

export default function Pricing() {
  return <PricingPage />;
}
