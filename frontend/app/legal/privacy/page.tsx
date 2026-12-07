import type { Metadata } from "next";
import { LegalPage } from "@/features/offer/components/LegalPage";
import { displayOrMissing, siteConfig } from "@/lib/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const seller = displayOrMissing(siteConfig.sellerName, "NEXT_PUBLIC_SELLER_NAME");
  const email = displayOrMissing(siteConfig.supportEmail, "NEXT_PUBLIC_SUPPORT_EMAIL");

  return (
    <LegalPage title="Privacy Policy" updated="8 December 2026">
      <p>
        This policy explains what {siteConfig.name} (run by {seller}) collects and why. We collect as little as we can
        and use it only to deliver what you ordered.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your email address and name, so we can deliver your order and contact you about it.</li>
        <li>The material you send us: links, repositories, changelogs, past posts and your answers to our questions.</li>
        <li>If you choose to talk instead of type: a recording of your voice, only to turn it into text.</li>
        <li>
          If you pay: your name, UPI ID, the amount and the transaction ID (UTR), as UPI shows them to us, and the email
          you send us with the UTR. You pay from your own UPI app, so we never see your bank or card details.
        </li>
        <li>Basic server logs (such as IP address and browser type) to keep the site secure.</li>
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
          Payments: you pay by UPI through your own app and bank. We see what the UPI system shows the payee (your name,
          UPI ID, the amount and the UTR) and the email you send us, and use them only to confirm the payment.
        </li>
        <li>
          AI drafting: Google (Gemini API) processes the material needed to draft your posts. Under{" "}
          <a href="https://ai.google.dev/gemini-api/terms">Google&apos;s Gemini API terms</a>, Google may keep that text,
          have people review it, and use it to improve its products. Please don&apos;t paste anything confidential or
          sensitive.
        </li>
        <li>
          Voice recordings: Groq turns them into English text. Groq says it{" "}
          <a href="https://console.groq.com/docs/your-data">doesn&apos;t normally keep them</a>, but may keep the recording
          and its text in the United States for up to 30 days to fix errors or look into abuse, or longer if the law
          requires it. <a href="https://console.groq.com/docs/legal/services-agreement">Groq&apos;s terms</a> don&apos;t
          let it train AI models on them without our permission, and we don&apos;t give it.
        </li>
        <li>
          If Groq can&apos;t turn a recording into text, we send it to Google&apos;s Gemini API instead. Under the Gemini
          terms above, Google may keep the recording, have people listen to it, and use it to improve its products. Please
          don&apos;t say anything confidential, like a client&apos;s name.
        </li>
        <li>Hosting: Netlify, with Cloudflare in front of our own domain.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Text you paste into {siteConfig.name} is sent to the Gemini API to write your roast, questions and posts, and is
        not stored by us. We only keep a short-lived counter of how many times your IP address or access code has used
        the service.
      </p>
      <p>
        Recordings start only when you press the button. Yours passes through our server to Groq, and to the Gemini API
        if Groq can&apos;t turn it into text. It is not stored by us. If sending fails, your browser tab holds it so you can try again, until it is sent, you record
        again or leave the page. The text you get back is handled like text you paste.
      </p>
      <p>
        Facts and example posts you choose to save are kept in your own browser, not on our servers, until you delete
        them. The ones a rewrite uses are sent with it and handled like the rest of your text.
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
