import type { Metadata } from "next";
import { PricingPage } from "@/features/offer/components/PricingPage";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Roasts are free. Fix packs from ₹299 / $5, pay once, never expire.",
};

export default function Pricing() {
  return <PricingPage />;
}
