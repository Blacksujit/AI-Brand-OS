# 035 Public launch: open the product, paywall after 3 free, self-serve Pro, launch look

Status: APPROVED 2026-12-20. Founder answers:
- D1 = (a) 3 free rewrites per Google account; sign-in needed to rewrite; roast stays open without sign-in. Opening sign-in to everyone changes lib/auth/eligibility.ts.
- D2 = list Pro on Gumroad (via the Gumroad MCP) AND keep manual UPI for now (founder cannot afford payment reserves now). Gumroad license verify for instant codes is the S3 build; UPI QR + hand-sent codes stay.
- D3 = GitHub Sponsors (plus UPI tip, as recommended).
- D4 = DONE 12-20: repo renamed Blacksujit/AI-Brand-OS -> Blacksujit/plainspoke (old URL 301s; local origin updated).

## 1. What the founder asked (2026-12-20)
1. The Monday brief is Pro, but the page shows the full form to anyone. Wrong flow.
2. Security and feature gaps remain.
3. Are the core beta features done, so the waitlist can go and the real product can launch?
4. Visitors get 3 free tries, then a payment page, like other viral apps.
5. List on Product Hunt and similar sites. It is open source: add a GitHub star link, a contribute page and a "buy me a coffee" link.
6. The UI is good but not launch grade. Design each element like a designer first (frames), place the eye-catching moments where they show how we solve the user's problem, then build.

This reverses the 12-14 rule "waitlist until 3 paying customers". The founder's 12-20 instruction wins.

## 2. Findings (checked, not assumed)
- **Monday brief is safe on the server, wrong in the UI.** Prod `POST /api/brief` with valid answers: no code -> 402 "part of Pro"; fake code -> 402 "isn't valid" (lib/brief/service.ts:51-55 checks the code before any model call). The page still lets a free visitor answer every question and only refuses on submit, so they waste the effort. That is a UX defect, not a leak.
- **Core features are all built** (docs/mvp/08-feature-list.md): junk filter, roast + share card, model judge, questions + rewrite, source per sentence, fact vault, voice, Monday brief, X/Threads versions, client workspaces, Google accounts + sync (034, live on prod since 12-20). Nothing core blocks an open launch.
- **What blocks it is the access model and money, not features:**
  - Free use today = 3 rewrites per IP per day (FIX_FREE_DAILY), roast 10/day. That is a daily allowance, not "3 tries then pay", and an IP is shared by offices and changes on mobile.
  - Payment is manual UPI: the buyer pays, sends the UTR, the founder sends a code by hand. With strangers from a launch that loses most buyers (no instant access) and does not scale.
  - Sign-in is limited to code holders (lib/auth/eligibility.ts).
- **Security gaps found:**
  - Prod sends no Content-Security-Policy, no frame-ancestors / X-Frame-Options, no Referrer-Policy (HSTS and nosniff are set).
  - No global daily spend cap on model calls: an open launch plus IP rotation can burn the model budget.
  - GEMINI_API_KEY and ROAST_CARD_SECRET are not marked secret in Netlify (open since 12-18).
  - A signed-in session is not ended when its access code expires (decision deferred in 034).
- **Open source state:** repo Blacksujit/AI-Brand-OS is public, MIT, 1 star. Name still says BrandOS.

## 3. Research (summary, sources in section 8)
- Launch sites: launch Tue-Thu at 12:01 AM Pacific; one main button on the landing page; a benefit-led one-line tagline; plan a week of follow-up posts. For open source, count email signups first and GitHub stars second. These come from practitioner playbooks, not controlled data.
- Paywalls: show the limit after the user has seen value, not before; use one limit people understand (for AI tools, a number of uses, since each use costs money); prompt at the limit with what they get by paying. No source tests "3 uses" exactly: we measure it.
- Landing pages 2026: show the real product in the hero (live demo, not a description); answer in seconds what it does, who it is for, what happens on click.
- Payments without a company in India: Gumroad takes UPI and cards, pays out in INR, fee about 10% + $0.50 per sale, and issues license keys that our server can verify with `POST https://api.gumroad.com/v2/licenses/verify` (no secret needed; response says refunded/disputed). Razorpay has low fees but needs KYC and takes days.

## 4. Scope (slices, in build order)
S1 **Access model** (backend, security-critical)
- WAITLIST_ONLY off; /try open to all. Roast stays free without sign-in (the shareable hook).
- Free rewrites: 3 in total per person (see D1), then the paywall screen. Pro codes keep working.
- Global daily cap on model calls (env, e.g. MODEL_DAILY_CAP) -> friendly "busy, come back tomorrow" when hit; logged.
S2 **Paywall and Pro UX**
- One Paywall component used at the 3rd-use limit, on /brief and on X/Threads versions: what they get, price (unchanged: Rs 149 / 999 / 2,999), one button.
- /brief: signed-out or free visitors see a locked preview (the three questions greyed, a sample brief post) and the unlock button, never the live form.
S3 **Self-serve payment** (D2): buyer pays, gets a code instantly, enters it once (or it attaches to their account). UPI QR stays as a fallback.
S4 **Security hardening**: CSP (report-only first, then enforce), frame-ancestors 'none', Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy; spend cap from S1; founder marks the two Netlify vars secret; end sessions whose code expired (or record that sessions outlive codes, founder call later).
S5 **Open source and community**: GitHub star button with live count (server-side, cached 1 h), /open-source page (what is open, how to run it, how to contribute, good first issues), CONTRIBUTING.md, README refresh, support link (D3), footer links. Repo rename (D4).
S6 **Launch UI (design first)**: a design board of every landing section as frames, published for approval before code. Direction: the hero IS the product (paste or pick a generic post, the red pen marks it live, then the rewrite with a source chip per sentence); a problem -> how it works -> proof -> price -> open source story; no fake numbers, logos or testimonials (honest by design). Then build section by section, 390 and 1440 px.
S7 **Launch kit**: Product Hunt listing (tagline, 4-5 gallery images, first comment, maker video), plus Show HN, Peerlist Launchpad, Indie Hackers, BetaList, dev.to post; launch day Tue-Thu 12:01 AM PT.

## 5. Acceptance (per slice, short)
- S1: a fresh visitor gets exactly 3 rewrites, the 4th shows the paywall; a valid Pro code is never stopped by the free limit; cap hit -> no model call; tests fail first.
- S2: /brief never shows the live form without Pro; paywall copy reviewed by founder.
- S3: a real test purchase from a second device unlocks Pro within a minute with no founder action; a refunded key stops working.
- S4: headers present on prod; CSP report-only shows no violations on all pages for one day before enforcing.
- S5: star count shown, links work, no secret in the client.
- S6: design board approved before code; Lighthouse performance and accessibility at least 90 on / and /try at 390 px.
- S7: listing text and images ready the day before launch.

## 6. Decisions for the founder
- D1 How the 3 free rewrites are counted: (a) per Google account: sign-in needed to rewrite, roast stays open. Hard to abuse, gives us an email per user, but adds a step before the first rewrite. (b) per browser + IP, no sign-in: zero friction, easy to reset (new browser / mobile data). Recommendation: (a), with the roast as the no-sign-in hook.
- D2 Payment: (a) Gumroad: live today, instant code, UPI + cards, but about 10% + $0.50 per sale (about 39% of Rs 149, about 14% of Rs 999). (b) Razorpay: about 2%, needs KYC, days to approve. (c) keep manual UPI. Recommendation: Gumroad now (Founding Rs 999 and Done-for-you are the main sellers; fee acceptable there), Razorpay applied for in parallel and swapped in later. Prices stay as shown.
- D3 Support link: GitHub Sponsors, Buy Me a Coffee, or a UPI tip on our own page. Recommendation: GitHub Sponsors (fits an open-source repo, no extra account) plus the UPI tip for Indian users.
- D4 Rename the repo AI-Brand-OS -> plainspoke (GitHub keeps redirects). Recommendation: yes, before launch.

## 7. Not in scope
New writing features, price changes, F19 edit learning, plainspoke-lint.

## 8. Sources
- Product Hunt 2026 playbooks: https://gingiris.github.io/growth-tools/blog/2026/04/24/product-hunt-launch-2026/ , https://www.tooljunction.io/guides/product-hunt-launch-checklist-2026 , https://dev.to/iris1031/product-hunt-for-open-source-the-step-by-step-playbook-1ab9
- Paywall timing and usage limits: https://kinde.com/learn/billing/conversions/freemium-to-premium-converting-free-ai-tool-users-with-smart-billing-triggers/ , https://freemius.com/blog/free-trial-strategy/
- Landing pages 2026: https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples , https://wisepops.com/blog/best-saas-websites
- Payments India: https://superprofile.bio/compare/gumroad-alternatives-india , https://razorpay.com/blog/how-to-accept-payments-from-indian-customers-without-a-local-entity/
- Gumroad license verify: https://app.gumroad.com/help/license-keys , https://dev.to/zsevic/license-key-verification-with-gumroad-api-58f9
