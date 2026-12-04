/**
 * Launch offer content: one source for the offer page, pricing and legal pages.
 * Prices are product decisions (docs/mvp/00_MVP_SPEC.md). Checkout links live in lib/config/site.ts.
 */

export type CheckoutKey = "packUsd" | "packInr" | "voicePackUsd" | "voicePackInr";

export interface Product {
  id: "release-pack" | "voice-pack";
  name: string;
  audience: string;
  priceUsd: number;
  priceInr: number;
  summary: string;
  includes: string[];
  deliveryHours: number;
  checkoutUsd: CheckoutKey;
  checkoutInr: CheckoutKey;
  featured: boolean;
}

export const products: Product[] = [
  {
    id: "release-pack",
    name: "Release Content Pack",
    audience: "For founders and devrel at developer-tool companies",
    priceUsd: 99,
    priceInr: 4999,
    summary:
      "Ten LinkedIn and X posts about what you actually shipped, written in your voice and checked by a human before you see them.",
    includes: [
      "10 posts (LinkedIn + X variants)",
      "Built from your repo, changelog or release notes",
      "Voice matched to 5 of your past posts",
      "A 3-question interview so the posts explain why, not just what",
      "Delivered within 24 hours, one round of edits",
    ],
    deliveryHours: 24,
    checkoutUsd: "packUsd",
    checkoutInr: "packInr",
    featured: true,
  },
  {
    id: "voice-pack",
    name: "Voice Pack",
    audience: "For engineers who post about their work",
    priceUsd: 9,
    priceInr: 799,
    summary: "Thirty posts in your voice, built from the projects and notes you give us.",
    includes: [
      "30 posts",
      "Voice matched to your past posts",
      "Built from links and notes you provide",
      "Delivered within 48 hours",
    ],
    deliveryHours: 48,
    checkoutUsd: "voicePackUsd",
    checkoutInr: "voicePackInr",
    featured: false,
  },
];

export const howItWorks: { title: string; body: string }[] = [
  {
    title: "Send your work",
    body: "A repo, a changelog, release notes or a PR. Add five posts you've written before, so we learn how you sound.",
  },
  {
    title: "Answer three questions",
    body: "Why you built it, what was hard, who it's for. Commits say what changed; these answers carry the why.",
  },
  {
    title: "Get posts you'd actually publish",
    body: "BrandOS drafts in your voice, a human reviews every post, and you get them back within a day.",
  },
];

export const faqs: { q: string; a: string }[] = [
  {
    q: "How is this different from asking ChatGPT?",
    a: "ChatGPT doesn't know your project or how you write. BrandOS starts from your repo and your past posts, then scores every draft against your own style before a person reviews it.",
  },
  {
    q: "Will the posts sound like AI?",
    a: "That's the problem we're built to fix. We flag generic phrasing, match your sentence rhythm and vocabulary, and a human edits anything that reads like a template. If you'd be embarrassed to post it, we redo it.",
  },
  {
    q: "Do you post on my behalf?",
    a: "No. You get the posts and publish them yourself. We never ask for your LinkedIn or X login.",
  },
  {
    q: "What do you do with my code and posts?",
    a: "We use them only to write your posts. We read public repos, or files you send. Nothing is used to train models, and we delete your material on request. See the privacy policy.",
  },
  {
    q: "What if I don't like the result?",
    a: "Tell us within 7 days and we'll either rewrite it or refund you in full. See the refund policy.",
  },
  {
    q: "Can I pay in rupees?",
    a: "Yes. Indian customers can pay in INR, including UPI. Everyone else pays in USD.",
  },
];
