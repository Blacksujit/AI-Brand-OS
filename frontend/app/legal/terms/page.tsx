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
        These terms cover your use of {siteConfig.name}, including a Pro plan or a done-for-you order. {siteConfig.name} is run by{" "}
        {seller}, an individual based in {siteConfig.sellerLocation} (&quot;we&quot;, &quot;us&quot;). By buying or
        using the service you agree to these terms.
      </p>

      <h2>What we provide</h2>
      <p>
        We help you write social media posts from material you give us (your drafts, past posts, notes and answers
        to our questions). We never post on your behalf: you copy or open each post and publish it yourself.
      </p>
      <ul>
        <li>
          <strong>Free:</strong> Specifics checks with no signup, and a few posts in total once you sign in.
        </li>
        <li>
          <strong>Pro:</strong> a 30-day or 12-month pass with a set number of posts per period, as shown on the{" "}
          <Link href="/pricing">pricing page</Link>. Each payment covers one period, starting when we confirm the
          payment. It doesn&apos;t renew automatically: to continue, you pay again. Unused posts don&apos;t carry over.
        </li>
        <li>
          <strong>Done for you:</strong> a one-time order in which we write the posts for you.
        </li>
      </ul>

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
          Posts are written with AI. Done-for-you orders are also reviewed by a person. Whatever you publish, you are
          responsible for checking its facts.
        </li>
        <li>We don&apos;t guarantee reach, followers, leads or any other result.</li>
      </ul>

      <h2>Payment</h2>
      <p>
        Prices are in Indian rupees (INR). You can pay for the 30-day Pro pass on Gumroad, by card or UPI: Gumroad
        takes the payment, and the license key it gives you starts your access when you enter it. You can also pay by
        UPI, from your own UPI app, directly to the UPI ID shown on the payment page: the transaction ID (UTR) is then
        your proof of purchase, and access starts once we have matched the payment. Either way, we never see your bank
        or card details.
      </p>

      <h2>Cancellation</h2>
      <p>
        Payments are non-refundable. Cancelling works as described in our{" "}
        <Link href="/legal/refund">cancellation policy</Link>.
      </p>

      <h2>Acceptable use</h2>
      <p>
        We may decline or cancel any order whose material is unlawful, infringes someone else&apos;s rights, or asks
        us to impersonate another person.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, our total liability for any claim is limited to what you paid us in the 12
        months before the claim.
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
