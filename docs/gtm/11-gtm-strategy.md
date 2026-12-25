# 11 GTM strategy (DRAFT v1, awaiting founder approval)

Status: spec phase. No code until approved. Evidence: `docs/research/09-gtm-tool-research.md`, `07-competitor-pass.md`.

## 1. Goal
Paying consultants BEFORE a public launch: paid early access through a waitlist, product hidden, personal invite link per paying person. Effort split about 90% marketing, 10% building (see section 4). Zero paid tools or ads.

## 2. Facts from the founder (12-14)
- X: 8 followers. LinkedIn: about 3,000 connections, mostly builders, no consultant audience.
- Product stays hidden. Waitlist is public; a person gets an invite link only when they are ready to pay (or have paid).
- Wants paying beta customers before launch.

## 3. What the research says
- Comparable tools grew from an existing audience or from people replying to the founder in public (research 09). We have neither at scale, so the plan cannot rely on posts reaching strangers.
- Pre-selling is documented but anecdotal: Content Snare sold a year of access plus discounted beta to a few hundred interested people, then ran a beta for the buyers; one founder reports 7 pre-orders (about $350) from a landing page; another 25 pre-sales (about $1,225). Pre-sales often depend on an existing audience. All self-reported. See research 09 part 2.
- For someone with no audience, LinkedIn advice converges on: comment on target people's posts (substantive, early), then DM after a real exchange; cold pitch DMs reply at about 1-2% (vendor blog, unverified); first customers usually come from people you already know.
- No source gives a price that converts for Indian consultants; our Rs 149 and Rs 999 prices remain untested.

## 4. Effort split
Of the founder's weekly hours: about 90% selling (conversations, comments, DMs, observed sessions), about 10% building. Builder mindset stays: building continues, but only items that make selling measurable or smoother (section 7). No new features until a person has paid. This is my reading of "90/10"; the founder said to keep shipping, so one small build item ships each week.

## 5. The pre-launch paid offer (what is different now)
The product already works (invite gate, rewrite with sources, vault). So this is paid early access, not a pre-sale of something unbuilt.
- Offer: Founding seat, Rs 999 for 12 months, 10 seats (already live at `/pay/founding-pro`, UPI only). Pro 30 days Rs 149 stays as the lower step.
- Terms (founder decision 12-14: NO refund policy, to avoid disputes): the protection for the buyer is trying first. Nobody pays before the 15-minute session on their own draft. The page says plainly: seat number, what you get, "no refunds, so try it on your draft first". Money is recorded only with a UTR. Open risk, not verified: Gumroad and card networks have their own refund and dispute rules, and Indian consumer law may apply; check before relying on "no refunds" and do not call it legal advice.
- Gumroad (founder has an account, checked 12-14: email confirmed, can publish, USD, one existing product, nothing else listed). Option for card payers outside UPI. Not verified: Gumroad's refund settings and whether Indian buyers can pay by UPI there. Research 03 notes a 10% + $0.50 fee. I will not publish a product without the founder's yes.
- Flow: person reaches waitlist or founder DM -> a 15-minute call or chat showing the red pen on THEIR draft (the free front door) -> they choose to pay -> personal invite code issued (`INVITE_CODES`, one per person) -> observed session.
- Pass bar stays: 3 of the first 10 offered pay within 7 days. If 0 pay, change audience or offer, not price.

## 6. Finding consultants with 3,000 builder connections (the part I work out)
Step A, done 12-14: the founder's export is at `D:\Basic_LinkedInDataExport_12-09-2026.zip.zip` (outside the repo, never commit it). Connections.csv has 2,721 rows (columns: name, URL, email, company, position, connected on). Keyword counts on the Position field, which overlap and are only a rough guide: consultant/advisor 71, coach 2, fractional/freelance/independent 12, founder/owner/CEO 114, marketing/content/brand 38, recruiter/HR 100, no position 257. Shortlist built 12-14 (local file outside the repo, with names): 33 candidates after dropping recruiters, students, engineers and employees of large firms. By hand-reading titles only about 4-6 look like people who sell their own advice (brand strategist, communication consultant, trainer, HR consultant); most of the rest are freelancers or engineers. Conclusion: the 3,000 builder connections hold very few buyers, so Step B (ask for introductions) and Step C (comment on consultants outside the network) carry the plan.
Step B, ask rather than pitch: the 3,000 know people. One personal message to each of the top matches: "Who do you know that writes LinkedIn posts to win clients and hates how generic they sound?" (introductions are the research's most repeated first-customer source).
Step C, comments: 10 substantive comments a day on posts by consultants (target list in `docs/gtm/05-target-list-method.md`), first hour after posting, adding a point or a concrete fix. After a real exchange, a DM offering to mark their last post for free.
Step D, one public artifact a week: a real marked post (with consent) made of the founder's own posts first, since the founder is the first test case.
X is ignored for now (8 followers); revisit after 20 users.

## 7. Building work (the 10%)
1. `ref` source on waitlist signups, so each row says which post or person brought it.
2. A weekly counts script (visits, signups by source, offers made, payments with UTR).
3. Founding-seat page: refund line and seat counter (manual).
4. TTFB fix (needs founder Cloudflare access).
No referral rewards before 20 users. No new product features.

## 8. Two agents
- Marketing agent (sonnet): reads the filtered list, drafts comments, DMs and the weekly summary; founder reviews and sends every message by hand. Nothing is posted or sent automatically (LinkedIn bans automation).
- Building agent: only section 7.
Both read this file and the weekly counts.

## 9. Weekly rhythm
Daily: 10 comments, 5 personal messages. Weekly: 1 public post, 3 offer conversations, counts review. Stop rule: after 3 weeks, if fewer than 10 named people have talked to us, revisit channel or audience before doing more of the same.

## 10. Not claimed
No conversion figure is promised. Every external number is anecdotal.

## 11. Decisions needed
1. Approve the paid early access terms in section 5, including the refund line.
2. Will you export your LinkedIn connections (Step A)? I will filter them locally and not read anything else.
3. Approve section 7 as the only build work this phase.
