import type { Metadata } from "next";
import { PricingPage } from "@/features/offer/components/PricingPage";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Roasts are free. Pro: every post fixed and ready for LinkedIn, X and Threads, ₹999 / $15 a month.",
};

export default function Pricing() {
  return <PricingPage />;
}
