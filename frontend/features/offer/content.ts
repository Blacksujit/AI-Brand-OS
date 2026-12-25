/**
 * Offer content: one source for the pricing page, paywall and legal pages.
 * Prices are product decisions (docs/mvp/04-premium-spec.md §8, decisions 7 and 8: INR only, paid by UPI).
 */
import { FREE_REWRITES } from "@/lib/fix/freeRewrites";

/** Everything a buyer can pay for; each one has a /pay/<id> page. */
export type PayableItemId = "pro-month" | "founding-pro" | "done-for-you";

export interface PayableItem {
  name: string;
  amountInr: number;
  /** What one payment buys, in plain words. */
  covers: string;
  /** What we do once the payment is matched. */
  afterPayment: string;
}

export const payableItems: Record<PayableItemId, PayableItem> = {
  "pro-month": {
    name: "Plainspoke Pro, 30 days",
    amountInr: 149,
    covers: "Pro for 30 days from the day you get your code. It doesn't renew by itself.",
    afterPayment: "We match the UTR to the payment and email you a Pro code.",
  },
  "founding-pro": {
    name: "Plainspoke Pro, founding seat",
    amountInr: 999,
    covers: "Pro for 12 months from the day we confirm your payment. Ten seats, for people who tried Plainspoke with us. It doesn't renew by itself.",
    afterPayment: "We match the UTR to the payment and email you a Pro code.",
  },
  "done-for-you": {
    name: "Plainspoke Done for you",
    amountInr: 2999,
    covers: "One order: 10 posts from your release, each edited by a person.",
    afterPayment: "We match the UTR to the payment and email you to collect your release details.",
  },
};

export function isPayableItemId(value: string): value is PayableItemId {
  return Object.hasOwn(payableItems, value);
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
  summary: "See how generic a post reads, and write your first few.",
  includes: [
    "Unlimited specifics checks",
    `${FREE_REWRITES} posts in total, written from your own details`,
    "LinkedIn version, with copy and open-in-LinkedIn",
    "Checks need no signup; posts need a Google sign-in",
  ],
};

export const proPlan: Plan & { price: { inr: number; item: PayableItemId }; periodFixes: number; inShort: string[] } = {
  id: "pro",
  name: "Pro",
  audience: "Founders and consultants who post every week",
  summary: "Every post in your words, ready for LinkedIn, X and Threads.",
  includes: [
    "200 posts in your 30 days",
    "Every post written for LinkedIn, X and Threads, each within the limit",
    "Monday brief: no draft needed, answer three questions about your week and get one post",
    "Generic score before and after, invented numbers flagged",
    "No auto-renew: you pay again only if you want more",
  ],
  /** The same plan in three short lines, for the screen where the free posts run out. */
  inShort: ["200 posts in your 30 days", "Each one also written for X and Threads", "A Monday brief that starts the week's post"],
  periodFixes: 200,
  price: { inr: payableItems["pro-month"].amountInr, item: "pro-month" },
};

/** One line under Pro on the pricing page; the cap of ten is kept by hand (spec 018 §4). */
export const FOUNDING_SEATS_TOTAL = 10;
/** Edited by hand when a UPI payment with a UTR arrives, in the same change that issues the code. There is no live count. */
export const FOUNDING_SEATS_TAKEN = 0;

export function seatsLeft(total: number = FOUNDING_SEATS_TOTAL, taken: number = FOUNDING_SEATS_TAKEN): number {
  return Math.max(0, total - taken);
}

/** Only the founding seat is capped. */
export function isSoldOut(item: PayableItemId, left: number = seatsLeft()): boolean {
  return item === "founding-pro" && left === 0;
}

export function seatsLine(left: number = seatsLeft(), total: number = FOUNDING_SEATS_TOTAL): string {
  return left === 0 ? "All founding seats are taken." : `${left} of ${total} seats left.`;
}

/** Where a buyer turns Pro on with a license key or an emailed code (spec 037). */
export const TURN_ON_PRO = { href: "/pro/start", label: "Turn on Pro", alreadyPaid: "Already paid? Turn on Pro" } as const;

/** The Gumroad way to buy Pro, 30 days (spec 035 S3): the license key on the Gumroad receipt page is the Pro code. */
export const GUMROAD_COPY = {
  heading: "Pay by card or UPI on Gumroad",
  body: 'After paying, copy the license key from your Gumroad receipt and paste it on our "Turn on Pro" page. Pro starts at once.',
  button: "Buy on Gumroad",
  orUpi: "Or pay by UPI here. We match your payment and email you a Pro code.",
} as const;

/** Shown above the QR: payments are never refunded, so the buyer is told before paying. */
export const PAY_NOTICE =
  "Try it on your own draft first. Payments are non-refundable, so pay only once you have seen it work for you.";

export const foundingSeat = {
  summary: "Tried Plainspoke with us? Pro for 12 months, 10 seats.",
  priceInr: payableItems["founding-pro"].amountInr,
  item: "founding-pro" as PayableItemId,
};

export const agencyPlan: Plan & { inr: number } = {
  id: "agency",
  name: "Agency",
  audience: "Writing for several clients",
  summary: "Client workspaces, approvals and a voice per client. Coming soon.",
  includes: ["Everything in Pro, per client", "Client workspaces and approvals", "Priority support"],
  inr: 3999,
};

/** The one-off service, kept apart from the plans. */
export const doneForYou = {
  name: "Done for you",
  summary: "We turn your release into 10 posts and a person edits every one.",
  priceInr: payableItems["done-for-you"].amountInr,
  item: "done-for-you" as PayableItemId,
};

/** Shown under the pricing headline. True because each UPI payment is a one-off `upi://pay` request, not a mandate. */
export const chargePromise = "You pay once. We never charge you again by ourselves.";

export interface Faq {
  q: string;
  a: string;
  /** Shown under the answer. */
  link?: { href: string; label: string };
}

export const faqs: Faq[] = [
  {
    q: "How is this different from asking ChatGPT?",
    a: "ChatGPT fills the gaps with stock phrases. We ask you two or three questions about the vague parts, like a ghostwriter would, and rewrite the post with only your answers. Any number you didn't give us gets flagged before you post.",
  },
  {
    q: "How do I get Pro after paying?",
    a: 'Copy the license key from your Gumroad receipt and paste it on the "Turn on Pro" page. If you paid our UPI ID instead, email us the UTR (the transaction ID your UPI app shows) and we email you a code to paste there. From then on, every post in that browser comes with X and Threads versions, and the Monday brief works there too.',
    link: TURN_ON_PRO,
  },
  {
    q: "Does it renew automatically? How do I cancel?",
    a: "It doesn't renew. Each payment covers one period (30 days, or 12 months for a founding seat), so there's nothing to cancel: when it ends, pay again to keep Pro, or don't and you're back on Free.",
  },
  {
    q: 'What does "200 posts in your 30 days" mean?',
    a: "One post is the questions plus the writing, with all its channel versions. Marking a draft doesn't count. A Monday brief counts as one post, and so does having us write the same post again. 200 is far more than a weekly poster uses; it's there so the service stays fast for everyone. If you do use them all, you can pay for another period.",
  },
  {
    q: "Will the post sound like AI?",
    a: "It keeps your words and your stance and swaps the fluff for your real details. You see the generic score before and after, so you don't have to trust us, and you can edit everything before posting.",
  },
  {
    q: "Do you post on my behalf?",
    a: 'Not yet. "Post it" opens LinkedIn, X or Threads with your text filled in, and you publish it yourself. Direct posting and scheduling are coming to Pro.',
  },
  {
    q: "What happens to the text I paste?",
    a: "We don't store it. It goes to Google's Gemini API to write the roast, the questions, the rewrite and the Monday brief, along with your answers and any saved facts or example posts they use. Google may keep it and use it to improve its products, and people at Google may read it. If Gemini is busy or over its limit, your rewrite goes to Groq as well. Groq doesn't normally keep it, but may for up to 30 days to fix errors or look into abuse, and its terms don't let it train AI models on it. Leave out anything confidential. The score itself is worked out without AI. See the privacy policy.",
  },
  {
    q: "Do I get an invoice?",
    a: "Gumroad emails you a receipt. If you paid our UPI ID instead, your UPI app keeps a record with its UTR; email us the UTR if you need a receipt from us.",
  },
  {
    q: "What if it isn't for me?",
    a: "Use the free posts first: payments are non-refundable. Pro never renews by itself, so you only pay for the periods you choose. See the cancellation policy.",
  },
  {
    q: "How do I pay?",
    a: "Pro for 30 days: by card or UPI on Gumroad, or straight to our UPI ID from GPay, PhonePe, Paytm or your bank's app. Everything else is by UPI only for now. Prices are in rupees.",
  },
];
