import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPage() {
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Refund Policy" updated="5 December 2026">
      <p>We want you to publish what we write. If that isn&apos;t the case, here&apos;s what happens.</p>

      <h2>Late delivery</h2>
      <p>
        If we don&apos;t deliver within twice the promised delivery time (48 hours for the Release Content Pack, 96
        hours for the Voice Pack), you can ask for a full refund, no questions asked.
      </p>

      <h2>Not happy with the posts</h2>
      <p>
        Within 7 days of delivery, tell us what&apos;s wrong. We&apos;ll rewrite the posts once. If you&apos;re still
        not happy, we refund you in full.
      </p>

      <h2>Before we start</h2>
      <p>If you cancel before we&apos;ve started work on your order, we refund you in full.</p>

      <h2>How to ask</h2>
      <p>
        Email {email} with your order email address. Approved refunds go back to the original payment method, usually
        within 5–10 business days depending on your bank and payment provider.
      </p>
    </LegalPage>
  );
}
