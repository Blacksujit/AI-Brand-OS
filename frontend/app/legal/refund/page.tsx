import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Cancellation Policy" };

export default function CancellationPage() {
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Cancellation Policy" updated="5 December 2026">
      <p>
        The free plan lets you try {siteConfig.name} before you pay. Please use it first, because payments are
        non-refundable.
      </p>

      <h2>Pro</h2>
      <p>
        Pro doesn&apos;t renew automatically, so there is nothing to cancel. Each payment covers one period: 30 days, or 12 months for a founding seat.
        When the period ends, you can pay again to continue, or do nothing and go back to the free plan. Payments
        already made are not refunded.
      </p>

      <h2>Done for you</h2>
      <p>You can cancel an order before we start work on it. Once work has started, the payment is not refunded.</p>

      <h2>Your legal rights</h2>
      <p>Nothing in this policy limits any right you have under the consumer laws that apply to you.</p>

      <h2>Contact</h2>
      <p>For a cancellation or a billing question, email {email} with your Gumroad receipt or the UTR of your payment.</p>
    </LegalPage>
  );
}
