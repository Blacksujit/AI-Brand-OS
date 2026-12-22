import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const seller = displayOrMissing(siteConfig.sellerName, "NEXT_PUBLIC_SELLER_NAME");
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Privacy Policy" updated="13 December 2026">
      <p>
        This policy explains what {siteConfig.name} (run by {seller}) collects and why. We collect as little as we can
        and use it only to deliver what you ordered.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your email address and name, so we can deliver your order and contact you about it.</li>
        <li>
          If you join the waitlist: your email address and, if you type one, the short note about what you write about.
          We use them only to send you an invite.
        </li>
        <li>The material you send us: links, repositories, changelogs, past posts and your answers to our questions.</li>
        <li>
          If you pay our UPI ID: your name, UPI ID, the amount and the transaction ID (UTR), as UPI shows them to us, and the email
          you send us with the UTR. You pay from your own UPI app, so we never see your bank or card details. If you pay on Gumroad: what Gumroad shows its sellers about
          a sale, such as your email, the amount and your license key, never your card details.
        </li>
        <li>
          How many times your internet address or access code has used the service, so the limits work. The address or
          code is scrambled with a secret key before it is saved with the number.
        </li>
        <li>Basic server logs (such as IP address and browser type) to keep the site secure.</li>
        <li>
          Visit counts: which pages are opened, from which kind of device and country, and how fast they load. This uses
          no cookies and doesn&apos;t follow you to other sites.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To write and deliver your posts.</li>
        <li>To answer your messages and handle billing questions.</li>
        <li>
          We do not sell your data, and we do not train AI models on your material. Google may use what we send to its
          Gemini API to improve its own products, as described below.
        </li>
      </ul>

      <h2>Who processes it</h2>
      <p>To run the service we rely on a small number of providers:</p>
      <ul>
        <li>
          Payments on Gumroad: Gumroad takes the payment under its own privacy policy, and we send it the license key you
          enter to check that it is valid.
        </li>
        <li>
          Payments by UPI: you pay through your own app and bank. We see what the UPI system shows the payee (your name,
          UPI ID, the amount and the UTR) and the email you send us, and use them only to confirm the payment.
        </li>
        <li>
          AI drafting: Google (Gemini API) processes the material needed to draft your posts. Under{" "}
          <a href="https://ai.google.dev/gemini-api/terms">Google&apos;s Gemini API terms</a>, Google may keep that text,
          have people review it, and use it to improve its products. Please don&apos;t paste anything confidential or
          sensitive.
        </li>
        <li>
          Backup for rewrites: if Gemini is busy or over its limit, we also send your post, your answers and any saved
          facts or example posts the rewrite uses to Groq, which writes it instead. Groq says it{" "}
          <a href="https://console.groq.com/docs/your-data">doesn&apos;t normally keep them</a>, but may keep what we send
          and what it writes in the United States for up to 30 days to fix errors or look into abuse, or longer if the law
          requires it. <a href="https://console.groq.com/docs/legal/services-agreement">Groq&apos;s terms</a> don&apos;t
          let it train AI models on them without our permission, and we don&apos;t give it.
        </li>
        <li>Hosting: Netlify, with Cloudflare in front of our own domain.</li>
        <li>
          Visit counts: Cloudflare Web Analytics counts page visits on our own domain without cookies. It never sees
          what you type.
        </li>
        <li>
          Waitlist: your email and note are stored in a Supabase database that only our server can read. We don&apos;t
          send it anything else.
        </li>
        <li>
          Usage counts: Upstash stores the scrambled addresses and codes with their numbers. We don&apos;t send it your
          text, name or email.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Text you paste into {siteConfig.name} is sent to the Gemini API to write your roast, questions and posts, and to
        Groq if Gemini can&apos;t take a rewrite. It is not stored by us.
      </p>
      <p>
        The daily count for your internet address is deleted within 3 days. The count for an access code is deleted 7
        days after the code ends. If a code has no end date, its count is kept.
      </p>
      <p>
        Waitlist emails and notes are kept in our database until you ask us to remove them. We don&apos;t send waitlist emails to anyone else, and we don&apos;t email you for anything
        except your invite.
      </p>
      <p>
        Facts and example posts you choose to save are kept in your own browser until you delete them. The ones a
        rewrite uses are sent with it and handled like the rest of your text.
      </p>
      <p>
        If you sign in, your people, facts and voice profile are also copied to our database so they reach your other
        devices. They are stored as plain text, separated by account so no other user can read them through the app,
        but whoever runs Plainspoke can read them in the database. Your drafts are not copied. &quot;Delete everything&quot;
        on your account page removes every copy and signs you out.
      </p>
      <p>
        Answers you type on the Monday brief are kept in that browser tab so a reload doesn&apos;t lose them. They are
        cleared when your post is written or you close the tab.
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
