import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPage() {
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Refund Policy" updated="5 December 2026">
      <p>We want you to publish what {siteConfig.name} writes. If that isn&apos;t the case, here&apos;s what happens.</p>

      <h2>Pro subscription</h2>
      <p>
        After your first payment we email your Pro access code within 12 hours. If it doesn&apos;t arrive in that
        time, you can ask for a full refund.
      </p>
      <p>
        If you&apos;re not happy, ask within 7 days of your first payment and we refund it in full, as long as
        you&apos;ve used fewer than half of the period&apos;s fixes.
      </p>
      <p>
        Renewal payments are not refunded. You can cancel anytime from the link in your payment email: you keep Pro
        until the end of the period you paid for, and you aren&apos;t charged again.
      </p>

      <h2>Done for you</h2>
      <p>
        If we don&apos;t deliver within 48 hours (twice the promised 24), you can ask for a full refund. Within 7 days
        of delivery, tell us what&apos;s wrong and we&apos;ll rewrite the posts once. If you&apos;re still not happy,
        we refund you in full. If you cancel before we&apos;ve started, we refund you in full.
      </p>

      <h2>How to ask</h2>
      <p>
        Email {email} with your order email address. Approved refunds go back to the original payment method, usually
        within 5–10 business days depending on your bank and payment provider.
      </p>
    </LegalPage>
  );
}
