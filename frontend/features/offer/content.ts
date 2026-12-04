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
    summary: "20 generations, so 60 posts in your voice. Use them whenever.",
    includes: [
      "20 generations (3 posts each)",
      "LinkedIn, X and one-liner formats",
      "Generic-o-meter on every run",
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
    summary: "100 generations, so 300 posts. The best value if you ship often.",
    includes: [
      "100 generations (3 posts each)",
      "Everything in Starter",
      "Use it for several projects or clients",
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

export const howItWorks: { title: string; body: string }[] = [
  {
    title: "Paste how you write",
    body: "Two to five posts you've written before. BrandOS copies your rhythm, your casing, your jokes, and your habit of never using emoji (if you have one).",
  },
  {
    title: "Paste what you shipped",
    body: "Release notes, a PR, a changelog, or a few lines in plain words. Add why it mattered. The why is what people actually read.",
  },
  {
    title: "Copy, tweak, post",
    body: "You get a LinkedIn post and two X posts, plus a Generic-o-meter score that flags stock AI phrases before your readers do.",
  },
];

export const faqs: { q: string; a: string }[] = [
  {
    q: "How is this different from asking ChatGPT?",
    a: "ChatGPT writes like ChatGPT. BrandOS writes from your own past posts, is told never to invent facts, and checks every draft for the phrases that make readers scroll past.",
  },
  {
    q: "Do I need an account?",
    a: "No. You get 3 free runs a day with no signup. If you buy a pack, we email you an access code; paste it under \"Have an access code?\".",
  },
  {
    q: "Will the posts sound like AI?",
    a: "Less than anything else we've tried, and the Generic-o-meter shows you the score so you don't have to trust us. Paste more of your own posts for a closer match.",
  },
  {
    q: "Do you post on my behalf?",
    a: "No. You copy the posts and publish them yourself. We never ask for your LinkedIn or X login.",
  },
  {
    q: "What happens to the text I paste?",
    a: "It's sent to the AI model to write your posts and isn't stored by us. We don't use it to train models. See the privacy policy.",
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
