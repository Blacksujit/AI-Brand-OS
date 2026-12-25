# Brand spec: Plainspoke (replaces "BrandOS")

Status: APPROVED by the founder (2026-12-05).

## 1. Requirements
- "BrandOS" reads as generic AI tooling. The product is a red pen for founder posts, not an OS.
- Name: **Plainspoke**. Tagline: **Say it plain.**
- Promise (honest by design): *Posts that sound like you, not like AI. No invented numbers. No fake stories. Every line comes from your answers.*
- The promise is a product rule, not just copy: the rewrite prompt forbids invented facts and motives, and the
  `unsupported` check flags numbers the user never gave (spec 03). Copy must never claim more than that.
- Launch tone: short, plain, confident. No hype words ("revolutionary", "game-changing", "unlock"), no emoji in UI copy.

## 2. Scope of the rename
Visitor-facing surfaces only, all read from one source where possible:

| Surface | File | Change |
|---|---|---|
| Wordmark, legal, contact, footer | `lib/config/site.ts` | `name` = "Plainspoke", new `tagline` field |
| Page title, meta, OG/Twitter text | `app/layout.tsx` | title + description carry the promise; template uses `siteConfig.name` |
| Share image footer | `app/api/og/route.tsx` | "Plainspoke · Slop Score" |
| Homepage hero subtitle | `features/roast/copy.ts` | adds the honest promise |
| Header | `features/offer/components/OfferHeader.tsx` | wordmark + tagline |
| Refund page, FAQ, mailto subjects | `app/legal/refund`, `features/offer/content.ts`, `CheckoutButton.tsx`, `PricingPage.tsx` | read `siteConfig.name` |

Out of scope (deliberately unchanged):
- localStorage keys (`brandos.accessCode`, `brandos-theme`, stores): invisible, and renaming them would drop a paying
  user's saved Pro code.
- The legacy app routes (`/landing`, `/app`, onboarding, login): not linked from the live site; removed later.
- Repo name, Vercel project name, package name: internal.
- GTM docs: rewritten when outreach restarts.

## 3. Open items for the founder
- Domain: check `plainspoke.com` / `.app` / `.co` availability before buying.
- Trademark: a web search (2026-12-05) found no product named Plainspoke; do a proper search (USPTO, India IP) before spending on the name.
- Logo: wordmark only for now (Sofia Sans Extra Condensed, red-pen accent).
