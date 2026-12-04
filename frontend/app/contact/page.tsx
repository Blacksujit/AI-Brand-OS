import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const seller = displayOrMissing(siteConfig.sellerName, "NEXT_PUBLIC_SELLER_NAME");
  const email = siteConfig.supportEmail;

  return (
    <LegalPage title="Contact" updated="5 December 2026">
      <p>
        {siteConfig.name} is run by {seller}, based in {siteConfig.sellerLocation}. A real person reads every message,
        and we usually reply within one working day.
      </p>
      <h2>Email</h2>
      <p>
        {email ? <a href={`mailto:${email}`}>{email}</a> : displayOrMissing(null, "NEXT_PUBLIC_SUPPORT_EMAIL")}
      </p>
      <p>For orders, include the email address you paid with.</p>
    </LegalPage>
  );
}
