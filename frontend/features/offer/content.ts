/**
 * Launch offer content: one source for the offer page, pricing and legal pages.
 * Prices are product decisions (docs/mvp/01_POST_STUDIO_SPEC.md). Checkout links live in lib/config/site.ts.
 */

import type { CheckoutKey } from "@/lib/config/site";

export type { CheckoutKey };

export interface Product {
  id: "starter" | "pro" | "done-for-you";
  name: string;
  audience: string;
  priceUsd: number;
  priceInr: number;
  summary: string;
  includes: string[];
  checkoutUsd: CheckoutKey;
  checkoutInr: CheckoutKey;
  featured: boolean;
}

export const products: Product[] = [
  {
    id: "starter",
    name: "Starter",
    audience: "Post once or twice a week",
    priceUsd: 5,
    priceInr: 299,
    summary: "20 fixes. Each one asks what only you know and rewrites the post with it.",
    includes: [
      "20 fixes (questions + a rewrite with your details)",
      "Before and after Slop Score on every fix",
      "20 Post Studio runs too",
      "Never expires, no subscription",
    ],
    checkoutUsd: "starterUsd",
    checkoutInr: "starterInr",
    featured: false,
  },
  {
    id: "pro",
    name: "Pro",
    audience: "Post every day, or for a few projects",
    priceUsd: 12,
    priceInr: 799,
    summary: "100 fixes. The best value if you post often or write for clients.",
    includes: [
      "100 fixes",
      "Everything in Starter",
      "100 Post Studio runs too",
      "Never expires, no subscription",
    ],
    checkoutUsd: "proUsd",
    checkoutInr: "proInr",
    featured: true,
  },
  {
    id: "done-for-you",
    name: "Done for you",
    audience: "Launching something and short on time",
    priceUsd: 49,
    priceInr: 2999,
    summary: "We turn your release into 10 posts and a person edits every one. Delivered within 24 hours.",
    includes: [
      "10 posts from your repo, changelog or notes",
      "A human edits every post",
      "Delivered within 24 hours, one round of changes",
      "Refund if you wouldn't post them",
    ],
    checkoutUsd: "dfyUsd",
    checkoutInr: "dfyInr",
    featured: false,
  },
];

export const faqs: { q: string; a: string }[] = [
  {
    q: "How is this different from asking ChatGPT?",
    a: "ChatGPT fills the gaps with stock phrases. BrandOS asks you two or three questions about the vague parts, like a ghostwriter would, and rewrites the post with only your answers. Any number you didn't give us gets flagged before you post.",
  },
  {
    q: "Do I need an account?",
    a: "No. Roasts are always free and you get 3 free fixes a day, no signup. If you buy a pack, we email you an access code; paste it under \"Have an access code?\" when the free fixes run out.",
  },
  {
    q: "Will the rewrite sound like AI?",
    a: "It keeps your words and your stance and swaps the fluff for your real details. You see the Slop Score before and after, so you don't have to trust us, and you can edit everything before posting.",
  },
  {
    q: "Do you post on my behalf?",
    a: "No. \"Post it\" opens LinkedIn with your text filled in, and you publish it yourself. We never ask for your LinkedIn or X login.",
  },
  {
    q: "What happens to the text I paste?",
    a: "It's sent to the AI model to score, question and rewrite it, and isn't stored by us. We don't use it to train models. See the privacy policy.",
  },
  {
    q: "What if I don't like it?",
    a: "Ask within 7 days and we refund you in full, as long as you've used less than half the pack. See the refund policy.",
  },
  {
    q: "Can I pay in rupees?",
    a: "Yes. Pay in INR with UPI or cards, or in USD from anywhere else.",
  },
];
