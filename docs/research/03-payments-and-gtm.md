# 03 - Payments (India solo founder) and 14-day GTM

Research date: 2026-12-04. Method: web search and page fetches. Many sources are vendor blogs with a bias (Dodo, Paddle, Razorpay, Skydo, Winvesta all sell something). Items marked **[UNVERIFIED]** came from one secondary source or my general knowledge and must be checked on the vendor's own page before you rely on them. Not legal or tax advice.

---

## PART A - Payments

### A.1 Recommendation (short)

| Rank | Path | Why |
|---|---|---|
| **#1** | **Dodo Payments** (Merchant of Record, "Individual" account type) | Officially supports individuals/sole proprietors without a company, stated typical verification 1-3 business days, handles global tax as MoR, supports subscriptions, UPI + international cards, hosted checkout links. |
| **#2 (parallel, start day 1)** | **Razorpay** Payment Links/Pages for Indian customers (UPI/cards), with **Polar.sh** or **Gumroad** as the global fallback | Razorpay is the standard INR rail. Its international cards are for registered businesses; an individual is told to use PayPal. So it covers India well, not global. |
| Emergency | **Gumroad** (live in minutes, MoR, Indian bank payouts in INR) | Not a good SaaS billing system, but a legit way to take the first money while Dodo verifies. 10% + $0.50 fee. |

Do not plan around: Stripe India (invite-only), Lemon Squeezy (bank payouts need Stripe pre-approval, PayPal fallback), Paddle (no official confirmation for Indian individuals).

### A.2 Comparison

| Provider | Indian individual / sole prop can sign up? | KYC and time | International payments | MoR? | Fees | Payout to Indian bank | Subscriptions | No-code checkout link |
|---|---|---|---|---|---|---|---|---|
| **Dodo Payments** | Yes. Docs define "Individual: people without a company registration or business tax ID". | Product info form, Persona ID + selfie, bank verification, monitoring review. Docs: "Typical verification time: 1-3 business days". Name on bank account must match ID. Possible volume caps/reserve at start [UNVERIFIED, third-party]. | Yes, cards + APMs, 135+ currencies [vendor claim] | Yes | 4% + 40c base. Subscriptions +0.5%. International cards/APMs +1.5%. India domestic (INR, cards + UPI) 4% + 15c. Payout fees conflict between pages (free vs $5 under $1000, $25 SWIFT for USD) - confirm. | Yes. Whether payouts land in INR or USD/SWIFT is conflicting across sources [UNVERIFIED]. | Yes | Yes (payment links/checkout sessions) |
| **Razorpay** | Yes for domestic. International: docs say registered businesses can take international cards; "individuals must integrate PayPal" for international. Sole prop appears as a business type in onboarding but is not named in the international eligibility text. | Personal PAN (individual) or business PAN, address proof, Video KYC (about 3-4 min, Aadhaar + PAN). 2026 master KYC: sole props need 2 business documents [from a search summary, verify]. No official activation SLA; third-party guides say 2-3 business days for international. | Request activation under Settings > International Payments. Payment Links, Pages, Subscriptions all support international. Settles in INR. Purpose code chosen at onboarding. | No (you are the exporter, you handle GST) | International about 3% + platform fee; one undated page, check dashboard | Yes, INR settlement | Yes (Subscriptions) | Yes (Payment Links / Pages) |
| **Stripe India** | Invite-only since May 2024. New Indian businesses cannot self-sign up. Only registered entities (company, LLC, sole prop) can take international payments; individuals cannot. | Request an invite from sales; no timeline published. IEC needed for goods; optional for services unless Amex. | Yes once invited | No | n/a | Yes, INR | Yes | Yes (Payment Links) |
| **Lemon Squeezy** | Account yes, but bank payouts for India require Stripe pre-approval. Otherwise PayPal payouts. | Standard seller KYC | Yes | Yes | 5% + 50c [secondary] | Stripe bank payout 1% per payout only if pre-approved; PayPal 3% (cap $30). | Yes | Yes. Under Stripe since 2024. Managed Payments (Stripe) GA April 2026 [secondary] and India not in its listed countries [secondary]. Treat LS as a legacy risk. |
| **Paddle** | Paddle's blog says Indian sellers can start without local banking. India not on its unsupported list [Lilach Bullock blog, secondary]. No official statement on individuals or Indian-bank payouts. | Domain review, business verification (not required for individuals/sole traders), identity verification. No time published. | Yes | Yes | 5% + 50c typical [UNVERIFIED] | Monthly, USD, $100 min [secondary]; likely SWIFT | Yes | Yes, but approval for a pre-revenue individual tends to be strict [UNVERIFIED] |
| **Gumroad** | Yes | Fast. Bank payout to India in INR; $100 minimum [Winvesta, secondary] | Yes | Yes since 1 Jan 2025 per Gumroad's own pages | 10% + $0.50 plus card processing (2.9% + 30c) and PayPal costs [per Gumroad fee page]. 30% on Gumroad-Discover sales. | Yes (INR, weekly/monthly/quarterly). PayPal Connect reportedly unavailable in India [UNVERIFIED]. | Yes (memberships) | Yes, product page = link |
| **Polar.sh** | India is on the payout country list. Individuals allowed "if Stripe Connect Express supports individuals in your country" - you must test this for India. | Stripe Connect Express KYC. Stripe may show an "invite-only" notice you can ignore, per Polar docs. | Yes, customers anywhere except sanctioned countries | Yes | 4% + 40c; reports of a May 2026 increase [UNVERIFIED]. Plus Stripe payout fees passed through (about $2/mo + 0.25% + 25c [secondary]) and cross-border conversion up to about 1% [secondary]. | Yes via Stripe Connect | Yes | Yes (checkout links) |
| **Cashfree** | Yes for domestic. Sole prop identified via PAN 4th char "P". New flow for signups after 1 Jan 2026 (Video KYC, beneficial-owner ID). | Paperless; settlement T+2 | International cards/PayPal advertised, INR settlement. Whether it is open to a sole prop for international is not confirmed [UNVERIFIED]. | No | International about 2.69-2.99% [promo page] | Yes, INR | Yes (Recurring) | Yes (Payment Links), but international on links not confirmed |
| **PayPal India** | Individual accounts are for personal use; business account needed for export receipts. Sources conflict on individuals receiving export income [UNVERIFIED]. | Business account + purpose code (e.g. software export) | Yes | No | About 4.4% + fixed fee, plus roughly 3-4% INR conversion markup [secondary] | Yes, INR | Yes | Yes (PayPal.me / payment links) |

Key official sources:
- Stripe India invite-only: https://support.stripe.com/questions/moving-to-invite-only-in-india and https://docs.stripe.com/india-exports
- Razorpay international payments: https://razorpay.com/docs/payments/international-payments?preferred-country=IN
- Razorpay KYC docs: https://razorpay.com/docs/payments/business-types-kyc-documents?preferred-country=IN
- Dodo verification: https://docs.dodopayments.com/miscellaneous/verification-process.md
- Dodo pricing: https://dodopayments.com/pricing
- Polar supported countries: https://polar.sh/docs/merchant-of-record/supported-countries
- Gumroad tax/MoR: https://gumroad.com/taxes and https://gumroad.com/help/article/121-sales-tax-on-gumroad
- Lemon Squeezy India payouts (secondary): https://www.winvesta.in/blog/businesses/lemon-squeezy-payouts-india-paypal-bank-fees
- Paddle India page: https://www.paddle.com/blog/payments-in-india and verification https://paddle.com/support/what-is-account-verification
- Cashfree international: https://www.cashfree.com/accept-international-payments-from-india/

2025-2026 policy changes found:
- Stripe: invite-only in India since May 2024; still invite-only in 2026; only existing accounts continue. Stripe also has 2025/2026 India verification/document-collection updates (https://support.stripe.com/questions/2025-updates-to-india-verification-requirements).
- Razorpay: 2026 Master KYC rules (sole props need 2 business documents); RBI PA-CB cross-border authorisation (dates in sources conflict - verify on the RBI register).
- Cashfree: new onboarding flow for signups after 1 Jan 2026 (Video KYC, BO identification); RBI cross-border licence.
- Gumroad: MoR for all sales from 1 Jan 2025.
- Lemon Squeezy: Stripe-owned; Stripe "Managed Payments" GA April 2026 per a secondary review [UNVERIFIED].
- Polar: fee increase reported May 2026 [UNVERIFIED].
- Dodo: UPI and RuPay supported for Indian customers.

### A.3 Why Dodo is #1 (and what could go wrong)

Pros: individual account explicitly supported; Dodo is the MoR, so you do not collect or remit EU VAT, US sales tax, etc.; subscriptions; UPI + international cards in one checkout; hosted checkout links before your app exists; 1-3 day stated verification.

Risks to check on day 1 (all [UNVERIFIED] until you see the dashboard):
1. Initial volume caps/reserves/long settlement for new accounts.
2. Payout currency and fee to an Indian bank (INR vs USD SWIFT, $5 small-payout fee).
3. Merchant Acceptance Policy: confirm "AI content/writing SaaS" is allowed. LinkedIn-voice mimicry could be questioned, so describe the product plainly as an AI writing assistant that learns the user's own voice.
4. Identity: ID name must exactly match the Indian bank account name. Use your passport/Aadhaar-name spelling in both places.
5. 3 identity attempts only; submitted forms cannot be edited without support.

### A.4 Exact steps (72-hour plan)

Hour 0-2 (day 1)
1. Prepare: PAN card, Aadhaar, passport (Dodo accepts government ID by country list - check India is accepted; ID uses Persona), a savings bank account in your name (name must match ID), a live website/landing page with product description, pricing, refund policy, terms and privacy policy, and contact email. A working URL is required because the product information form checks it against the live site.
2. Sign up at dodopayments.com, choose **Individual**, category SaaS. Submit Product Information Form, Persona KYC, bank verification. Do all three in one sitting.
3. In parallel, apply for Razorpay: register, choose Individual or Sole Proprietorship, personal PAN, address proof, bank account, Video KYC. Then request International Payments activation (note it may require PayPal for individuals).
4. Optional safety net: create a Gumroad account and a $X/month membership product so you can take payment links today if needed. Check Gumroad's acceptable-use rules for SaaS access.

Day 2
5. Create in Dodo: two products ("Pro monthly", "Pro annual" or founding-member lifetime) and hosted checkout links. Test in test mode, then live once forms are approved.
6. Wire a webhook (or manual process for the first customers: Dodo payment email -> you grant access). Manual fulfilment is fine for the first 20 users.
7. If Razorpay is approved, create Payment Links (INR price, UPI) for Indian users. Price in INR to avoid conversion friction.

Day 3
8. Do a real Rs/USD test purchase with your own card, confirm money appears, check payout timing and fee.
9. Put the checkout link on the landing page and your bio.

### A.5 Tax notes (not legal advice)

- Export of services is zero-rated under GST (IGST Act s.2(6) conditions: supplier in India, recipient outside India, place of supply outside India, payment in convertible foreign exchange, not a related-party). Sources: https://razorpay.com/blog/gst-export-services-india-guide/ and https://razorpay.com/blog/lut-in-gst/ and https://tallysolutions.com/gst/gst-software-saas-exports-international-clients/
- LUT (Letter of Undertaking) lets you export without paying IGST; file it annually on the GST portal. It requires a GST registration. Without LUT you pay 18% IGST upfront and claim a refund.
- Registration threshold for services is Rs 20 lakh (Rs 10 lakh in special-category states) [from my general knowledge; the search did not confirm it]. Inter-state or export suppliers may have to register regardless of turnover [UNVERIFIED - check IGST Act s.24 or ask a CA].
- With an **MoR** (Dodo, Polar, Gumroad, Paddle, Lemon Squeezy) the legal structure is usually: the MoR sells to the end customer and pays you a royalty/service fee, which can be treated as export of services by you. How the MoR's payout is classified for GST is something to confirm with a CA. Sources conflict on how it is invoiced.
- Indian customers: if you are unregistered and under the threshold, you do not charge GST yet; once you cross it, you must register and charge 18% on domestic sales. Dodo's INR checkout, as MoR, claims to handle this [UNVERIFIED].
- Payment in non-permitted INR can make the supply domestic and taxable at 18%. One source states this [secondary].
- Foreign-currency receipts need a purpose code (FIRC/e-FIRC). Software services is commonly P0802 [secondary - verify on the RBI list].
- Keep: invoices, FIRC/payout statements, MoR statements. Income tax: report as business/professional income; presumptive taxation (s.44ADA) may apply - ask a CA.
- A registered entity (sole prop GST + current account, or Pvt Ltd) is not required for Dodo/Gumroad, but Stripe and Razorpay international need one. Consider registering a sole proprietorship GST + Udyam after the first revenue. Udyam is free and fast.

---

## PART B - Go-to-market: first 100 paying users in 14 days, zero ad budget

Honest framing: 100 paying users in 14 days from a cold start is aggressive. No source I found documents a comparable AI-writing tool reaching 100 paying customers in 2 weeks with zero audience. Expect the outcome to depend on your existing audience. Treat 100 as a stretch goal; a healthier target is 100 signups -> 10-30 paid, then iterate. Founder-led outreach to people already in your network will drive most early paying users.

### B.1 Case studies actually found (verified from the cited page; numbers are the sources' own)

| Case | What it shows | URL |
|---|---|---|
| Hypefury (X scheduling tool) | First ~10 users came from replies to the founder's first tweet asking for thread scheduling; private beta; ~50 more invited, ~20 stuck; word of mouth took them to first 100 users; founder ran 30 min to 2 hr demos. A payment provider was integrated only months later (per one account), which in hindsight delayed revenue. | https://www.indiehackers.com/post/how-yannick-and-samy-scaled-hypefury-to-7-figures-case-study-38054ec9fa , https://baremetrics.com/blog/hypefury-growth , https://www.indiehackers.com/post/flying-past-23k-mrr-in-2-years-hypefury-45f73f0c0a |
| Kapwing (watermark loop) | Watermark on every exported clip; founder says it contributed significantly to growth, and most users keep it on even after removal became free. Caution: the tool has to be useful enough for users to tolerate it. | https://www.kapwing.com/blog/viral-how-we-used-watermarks-to-grow-a-startup/ |
| Notion Forms "built with" badge | Claimed growth from a small badge loop; vendor blog, weak evidence. | https://stormy.ai/blog/viral-loop-product-led-growth-notion-integration [UNVERIFIED] |
| Taplio / Tweet Hunter (acquired together) | Sources I found describe scale at acquisition (about 5,000 and 3,000 customers reported) and not the launch tactics. No first-100 story found. | https://www.indiehackers.com/post/318a451a36 (and the Hypefury links) |
| Supergrow | Own site claims 1200+ users; a Starter Story quote claims an MVP built in 48 hours and $220K+ ARR - single secondhand source, AI-compiled. | https://www.supergrow.ai/about-us , https://www.starterstory.com/businesses/supergrow-linkedin-personal-branding-tool/growth-channels [UNVERIFIED] |
| Free no-signup shareable humor tool acquired in a week | Anecdote on Indie Hackers about a shareable-post tool; the lesson "the artifact must carry standalone value for the recipient" came from a commenter. | https://www.indiehackers.com/post/my-side-project-got-acquired-within-1-week-3-lessons-ive-learned-about-marketing-virality-e8943022be [UNVERIFIED] |
| Dodo Payments + Indilingo (vendor case study) | An Indian language app reached 90+ countries using Dodo MoR. Vendor marketing. | https://dodopayments.com/case-studies/indilingo [vendor claim] |

I did not find a verified case study for Product Hunt, Show HN, Peerlist, or Reddit launches of a comparable AI writing tool, so the per-channel advice below is rules plus generic guidance, not proven playbooks for your category.

### B.2 Channels

**X / Twitter** (effort: 1-2 h/day, highest leverage for devs)
- Tactics: build in public with real screenshots; post before/after "generic AI post vs post in my voice"; reply to mid-sized dev accounts with useful content; offer 10 free "voice reports" to people who reply; DM only people who engaged first. Hypefury's first users came exactly from this pattern (reply -> private beta -> demos).
- Rules/pitfalls: links in the main post reduce reach, so put the link in a reply or bio. Buffer's analysis of 18.8M posts found link posts from non-Premium accounts had median engagement of zero after March 2025: https://buffer.com/resources/links-on-x/ . Minority sources claim 2026 boosts article links [UNVERIFIED]. X published its ranking code in January 2026 (per secondary blogs): https://socialpilot.co/blog/twitter-algorithm . I found nothing authoritative on shadowbans; avoid mass identical replies, auto-DMs, and follow/unfollow churn (these violate X's automation rules - verify at help.x.com).

**LinkedIn** (effort: 1 h/day; your ICP is here)
- Tactics: post 1/day for 14 days about the build; use your own product to write them and say so; put the link in the first comment; comment on 10 posts per day from engineers/creators; DM warm contacts personally.
- Pitfalls: LinkedIn prohibits scraping/automation tools and may restrict accounts; no mass connection requests with pitch templates. Cite posts as "made with X" in a non-spammy way. [LinkedIn rules from my general knowledge - verify in User Agreement s.8.2].

**Reddit** (effort: 1 h/day; high risk, high reward)
- Rules are set by each subreddit's mods; "9:1" is a community heuristic, not a Reddit rule: https://redship.io/blog/reddit-self-promotion-rules-2026
- Reported friendliness (secondary sources, check each sidebar): r/SideProject is the most launch-friendly; r/indiehackers allows promotion with conditions; r/SaaS restricts promotion to specific threads (e.g. Feedback Friday); r/webdev has a Showoff Saturday [from general knowledge, verify]. Sources: https://www.indiehackers.com/post/every-subreddit-has-different-unwritten-rules-and-heres-how-to-decode-them-before-posting-1wSck8RGykjDv4FAwS69 and https://www.indiehackers.com/post/what-subreddits-have-you-found-that-actually-allow-and-encourage-self-promotion-864d4da1cd
- Tactics: comment helpfully for a week first, then post a "I built X, here is what I learned" story, not a pitch; disclose you are the maker.
- Pitfalls: new accounts with promo posts get removed/shadowbanned; never ask for upvotes; do not post the same text in many subs.

**Hacker News / Show HN** (effort: 3-4 h on the day; low conversion for a B2C writing tool)
- Official: Show HN is for something people can actually try; landing pages and fundraisers excluded; no sign-up wall is preferred; see https://news.ycombinator.com/showhn.html and https://news.ycombinator.com/newsguidelines.html . Voting rings are detected [secondary]; do not ask friends to upvote. HN readers are hostile to AI-written content, so lead with the technical angle (how voice modelling works), and make it testable without payment.

**Product Hunt** (effort: 1 week prep + 1 day)
- Ranking formula is unpublished; timing advice conflicts between blogs (12:01 AM PT start; schedule up to a month ahead): https://blog.mean.ceo/product-hunt-launches-news-november-2026/ . Asking for upvotes is against the TOS per one source - rely on genuine comment engagement. Timing: launch once the product and payment flow have survived 1-2 weeks of real use, so likely after the 14 days. Putting it on day 12-14 is possible but the traffic from PH is mostly makers, not engineers who pay [my judgment].

**Indie Hackers** (effort: 30 min/day)
- Post a build log with real numbers (revenue after payment goes live), join the "what are you working on" threads. Genuinely useful for credibility; modest traffic. Posts about "how I got paid in India without Stripe" would resonate and are a good content hook [my judgment].

**Peerlist** (effort: 1-2 h; strong India dev audience)
- Launchpad is a weekly board; verified profile required; project details must be 100% complete; launch window opens Monday UTC; top 5 of the week get a backlink; zero tolerance for spam: https://help.peerlist.io/individual/launchpad/how-to-launch-a-project-on-peerlist-launchpad and https://help.peerlist.io/individual/launchpad/guidelines-faqs . Schedule your launch for Monday 2026-12-07 or 2026-12-14. Check the current rules on the help site because pages disagree about window length.

**dev.to / Hashnode** (effort: 2-3 h per article)
- One honest article: "I built a post generator that learns your voice - here's the prompt/eval approach" with code. Evergreen SEO; slow burn, few paying users in 14 days. Hashnode API is Pro-gated for some operations [per the Hashnode gql skill description].

**Discord / Slack dev communities** (effort: 30 min/day)
- Join first, be useful, share only in channels with a showcase/self-promo rule. Many servers ban unsolicited promotion - read the rules. Indian communities with showcase channels are the best bet [unverified which].

**Cold DMs / personal outreach** (effort: 1-2 h/day; the actual workhorse for first 100)
- List 150 engineers you know or who tweet/post often. Send a 3-line personal message offering a free voice report and a founding-member discount. Hypefury's pattern: talk to every early user, run demos, iterate. Expect a 10-20% reply rate and a small fraction paying [my estimate, unverified].

### B.3 Viral loop (post generator)

Recommended mechanic: **"Voice Report Card"** (free, no signup, shareable).
1. User pastes 3-5 of their past posts (or connects nothing). The tool returns a card: "Your voice: dry, specific, 14-word average sentence, you open with a number 40% of the time" plus 2 rewritten sample posts.
2. The card is a 1200x630 image with a share button ("Post to X / LinkedIn") and a small "Analysed by <Product>" footer that links with a ?ref= code. Shareable results from a free tool are the classic artifact loop; the Kapwing watermark case supports the watermark half: https://www.kapwing.com/blog/viral-how-we-used-watermarks-to-grow-a-startup/ . The Indie Hackers commenter's point applies: the card must be interesting to the viewer, not just flattering to the sharer.
3. Gate: report free; generating 10 posts in that voice is paid (or 3 free). Free-plan posts carry an optional "Written with <Product>" line the user can remove on paid plans (Kapwing-style) - but make it removable only on paid, and keep it subtle.
4. Referral: each shared card has a link; referrer gets +5 generations when a friend runs a report; give a paid-plan month for 3 paying referrals.
5. Metrics to watch: report completion rate, share rate, click-through on cards, paid conversion from report. Expected numbers are unknown; measure rather than assume.

Safety: do not publish another real person's voice analysis without consent (a "analyse any public account" feature is a viral hook but raises privacy/ToS risk and could trigger X/LinkedIn scraping violations). Keep analysis to the user's own pasted text.

### B.4 14-day calendar (assume payments go live by day 3; day 1 = 2026-12-05)

| Day | Date | Actions |
|---|---|---|
| 1 | Sat 12-05 | Submit Dodo (Individual) + Razorpay KYC. Landing page live with terms/privacy/refund. Create Peerlist and Reddit/IH profiles. Post the "I'm building X, here's the problem" thread on X and LinkedIn. Build waitlist form. |
| 2 | Sun 12-06 | Build Voice Report Card MVP (paste text -> card). Create products in Dodo test mode. DM 20 warm contacts for beta. Join 5 Discord/Slack communities and only read/help. |
| 3 | Mon 12-07 | Dodo approval expected 1-3 business days (check). Launch beta to waitlist. Peerlist Launchpad opens Monday UTC (only schedule if payment + product complete). Post build update on X. Reply to 10 dev accounts. |
| 4 | Tue 12-08 | First real checkout test. Founding-member offer (limited seats, honest). 20 more personal DMs. LinkedIn post with report-card screenshot. |
| 5 | Wed 12-09 | Share free report card publicly; offer to run reports for anyone who replies. Collect testimonials. Fix top 3 bugs. |
| 6 | Thu 12-10 | Payments live deadline. Announce "now accepting payments" on X/LinkedIn with a founding-member link. Post in r/SideProject (story-style, disclose maker) only if account has history. |
| 7 | Fri 12-11 | Indie Hackers build-log post with real numbers so far. 30 DMs. Short demo video (60-90s) of voice-matching. |
| 8 | Sat 12-12 | Write dev.to article (voice-modelling approach). Offer 10 free 1:1 voice reviews, collect feedback. |
| 9 | Sun 12-13 | Publish article; share on X and LinkedIn. Ship referral link. Rest of the day: reply to everything. |
| 10 | Mon 12-14 | Peerlist Launchpad launch (new weekly window), prepare complete project page. Drive friends/communities to comment genuinely, not to mass-upvote. |
| 11 | Tue 12-15 | Follow up with every free user who did not convert (personal message). Post a customer result/testimonial. |
| 12 | Wed 12-16 | Show HN only if there is a real try-it-now (no-signup report card). Technical title, be present in comments for hours. |
| 13 | Thu 12-17 | Reddit follow-up in subs where Day 6 went well. Send "what changed since you tried it" email to the list. |
| 14 | Fri 12-18 | Public retro post (numbers: visitors, report cards shared, paid). Decide whether to do a Product Hunt launch in early January (avoid year-end noise [my judgment]). |

Adjust after day 7 based on which channel actually produced paying users, and double down on that one.

### B.5 Minimum numbers to sanity-check the 100 goal (my arithmetic, not sourced)

For 100 paid users you need roughly 1,000-2,000 trial users at 5-10% paid conversion, or 300-500 if the offer is strong and personal. If report-card share rate is under 5%, the loop will not carry you and outreach must do the work. Plan for 20-40 paying users as the realistic base case and treat 100 as upside.

---

## Open items to verify on day 1
1. Dodo: payout currency/fees, early-account caps, acceptability of "AI writing assistant".
2. Razorpay: whether a sole proprietor (not only registered business) gets international cards, or only PayPal.
3. Polar: run Stripe's verification tool for India + Individual (fallback MoR).
4. GST registration, LUT, and MoR payout classification with a CA.
5. Each subreddit's current self-promo rules; Peerlist current Launchpad window; X automation rules.
