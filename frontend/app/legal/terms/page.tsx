import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  const seller = displayOrMissing(siteConfig.sellerName, "NEXT_PUBLIC_SELLER_NAME");
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Terms of Service" updated="5 December 2026">
      <p>
        These terms cover your use of {siteConfig.name} and any content packs you buy. {siteConfig.name} is run by{" "}
        {seller}, an individual based in {siteConfig.sellerLocation} (&quot;we&quot;, &quot;us&quot;). By buying or
        using the service you agree to these terms.
      </p>

      <h2>What we provide</h2>
      <p>
        We write social media posts for you, based on material you give us (repositories, changelogs, notes, past
        posts and answers to our questions). The service is a one-time digital service. It is not a subscription, and
        we never post on your behalf.
      </p>

      <h2>Your material</h2>
      <ul>
        <li>You confirm you have the right to share everything you send us.</li>
        <li>Don&apos;t send secrets, credentials, or confidential code you&apos;re not allowed to share.</li>
        <li>You keep ownership of your material. You give us permission to use it only to deliver your order.</li>
      </ul>

      <h2>The posts we deliver</h2>
      <ul>
        <li>Once delivered and paid for, the posts are yours to publish, edit or discard.</li>
        <li>
          Drafts are produced with AI assistance and reviewed by a person. You are responsible for checking facts and
          for what you choose to publish.
        </li>
        <li>We don&apos;t guarantee reach, followers, leads or any other result.</li>
      </ul>

      <h2>Payment</h2>
      <p>
        Prices are shown on the site in USD and INR. Payments are processed by our payment providers; we never see or
        store your card details. Your payment provider&apos;s receipt is your proof of purchase.
      </p>

      <h2>Delivery and refunds</h2>
      <p>
        Delivery times are listed with each product. Refunds follow our <Link href="/legal/refund">refund policy</Link>
        .
      </p>

      <h2>Acceptable use</h2>
      <p>
        We may decline or refund any order whose material is unlawful, infringes someone else&apos;s rights, or asks
        us to impersonate another person.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, our total liability for any claim relating to an order is limited to the amount
        you paid for that order.
      </p>

      <h2>Changes and governing law</h2>
      <p>
        We may update these terms; the date above shows the latest version. These terms are governed by the laws of
        India.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: {email}.</p>
    </LegalPage>
  );
}
