/**
 * Offer content: one source for the pricing page, paywall and legal pages.
 * Prices are product decisions (docs/mvp/04_PREMIUM_SPEC.md §1, §8). Checkout links live in lib/config/site.ts.
 */

import type { CheckoutKey } from "@/lib/config/site";

export type { CheckoutKey };

export type BillingInterval = "month" | "year";

export interface PlanPrice {
  inr: number;
  usd: number;
  checkout: CheckoutKey;
}

export interface Plan {
  id: "free" | "pro" | "agency";
  name: string;
  audience: string;
  summary: string;
  includes: string[];
}

export const freePlan: Plan = {
  id: "free",
  name: "Free",
  audience: "Try it on your next post",
  summary: "See how generic a post reads, and fix a few a day.",
  includes: [
    "Unlimited Slop Score roasts",
    "3 fixes a day (questions + a rewrite with your details)",
    "LinkedIn version, with copy and open-in-LinkedIn",
    "No signup",
  ],
};

export const proPlan: Plan & { prices: Record<BillingInterval, PlanPrice>; monthlyFixes: number } = {
  id: "pro",
  name: "Pro",
  audience: "Founders and consultants who post every week",
  summary: "Every post fixed, in your words, ready for LinkedIn, X and Threads.",
  includes: [
    "200 fixes a month",
    "Every fix written for LinkedIn, X and Threads, each within the limit",
    "Before and after Slop Score, invented numbers flagged",
    "Cancel anytime, GST/VAT invoice with every payment",
  ],
  monthlyFixes: 200,
  prices: {
    month: { inr: 999, usd: 15, checkout: "proMonth" },
    year: { inr: 9990, usd: 150, checkout: "proYear" },
  },
};

export const agencyPlan: Plan & { inr: number; usd: number } = {
  id: "agency",
  name: "Agency",
  audience: "Writing for several clients",
  summary: "Client workspaces, approvals and a voice per client. Coming soon.",
  includes: ["Everything in Pro, per client", "Client workspaces and approvals", "Priority support"],
  inr: 3999,
  usd: 49,
};

/** The one-off service, kept apart from the plans. */
export const doneForYou = {
  name: "Done for you",
  summary: "We turn your release into 10 posts and a person edits every one, within 24 hours.",
  priceInr: 2999,
  priceUsd: 49,
  checkoutInr: "dfyInr" as CheckoutKey,
  checkoutUsd: "dfyUsd" as CheckoutKey,
};

export const faqs: { q: string; a: string }[] = [
  {
    q: "How is this different from asking ChatGPT?",
    a: "ChatGPT fills the gaps with stock phrases. BrandOS asks you two or three questions about the vague parts, like a ghostwriter would, and rewrites the post with only your answers. Any number you didn't give us gets flagged before you post.",
  },
  {
    q: "How do I get Pro after paying?",
    a: "We email your Pro code within 12 hours of payment (usually much sooner). After any fix, open \"Already paid? Enter your Pro code\" under the X and Threads cards and paste it. From then on, every fix comes with X and Threads versions. Sign-in with your email replaces codes soon; your plan carries over.",
  },
  {
    q: "Can I cancel?",
    a: "Anytime, from the link in your payment email. You keep Pro until the end of the period you paid for, and you're not charged again.",
  },
  {
    q: "What does \"200 fixes a month\" mean?",
    a: "One fix is the questions plus the rewrite of one post, with all its channel versions. Roasts don't count. 200 is far more than a weekly poster uses; it's there so the service stays fast for everyone.",
  },
  {
    q: "Will the rewrite sound like AI?",
    a: "It keeps your words and your stance and swaps the fluff for your real details. You see the Slop Score before and after, so you don't have to trust us, and you can edit everything before posting.",
  },
  {
    q: "Do you post on my behalf?",
    a: "Not yet. \"Post it\" opens LinkedIn, X or Threads with your text filled in, and you publish it yourself. Direct posting and scheduling are coming to Pro.",
  },
  {
    q: "What happens to the text I paste?",
    a: "It's sent to the AI model to score, question and rewrite it, and isn't stored by us. We don't use it to train models. See the privacy policy.",
  },
  {
    q: "Do I get an invoice?",
    a: "Yes. Payments are handled by Dodo Payments, which issues an invoice with GST or VAT for every charge.",
  },
  {
    q: "What if it isn't for me?",
    a: "Ask within 7 days of your first payment and we refund it in full, as long as you've used fewer than half of the month's fixes. See the refund policy.",
  },
  {
    q: "Can I pay in rupees?",
    a: "Yes. Checkout shows INR to visitors in India and USD everywhere else.",
  },
];
