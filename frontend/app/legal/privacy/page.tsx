import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const seller = displayOrMissing(siteConfig.sellerName, "NEXT_PUBLIC_SELLER_NAME");
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Privacy Policy" updated="5 December 2026">
      <p>
        This policy explains what {siteConfig.name} (run by {seller}) collects and why. We collect as little as we can
        and use it only to deliver what you ordered.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your email address and name, so we can deliver your order and contact you about it.</li>
        <li>The material you send us: links, repositories, changelogs, past posts and your answers to our questions.</li>
        <li>
          Payment details are collected by our payment providers, not by us. We receive the order details they send us
          (name, email, amount, country).
        </li>
        <li>Basic server logs (such as IP address and browser type) to keep the site secure.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To write and deliver your posts.</li>
        <li>To answer your messages and handle billing questions.</li>
        <li>We do not sell your data, and we do not use your material to train AI models.</li>
      </ul>

      <h2>Who processes it</h2>
      <p>To run the service we rely on a small number of providers:</p>
      <ul>
        <li>
          Payments: you pay by UPI through your own app and bank. We see what the UPI system shows the payee (your name,
          UPI ID, the amount and the UTR) and the email you send us, and use them only to confirm the payment.
        </li>
        <li>AI drafting: Google (Gemini API) processes the material needed to draft your posts.</li>
        <li>Hosting: Vercel and Render.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Text you paste into the free Studio is sent to the Gemini API to write your posts and is not stored by us. We
        only keep a short-lived counter of how many times your IP address or access code has used it today.
      </p>
      <p>
        For done-for-you orders, we keep your material for up to 90 days after delivery so we can handle edits, then
        delete it. Order records
        are kept as long as tax law requires.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask us to access, correct or delete your personal data at any time, including under India&apos;s
        Digital Personal Data Protection Act, 2023, and the GDPR where it applies. Email {email} and we&apos;ll respond
        within 30 days.
      </p>

      <h2>Contact</h2>
      <p>Privacy questions: {email}.</p>
    </LegalPage>
  );
}
