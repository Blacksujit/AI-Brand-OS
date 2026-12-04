# 04 — Validation: is there a problem worth paying for, and what is our wedge?

Date: 2026-12-05. Status: research done, direction awaiting founder decision.
Evidence quality: mostly vendor blogs and comparison sites, plus one larger dataset (MagicPost, 40,937 posts).
**No customer interviews yet.** Everything below is a hypothesis until 10 real users confirm it (§6).

## 1. The founder's proposal, checked

> "Seamless connectors so the user posts from our app instead of copy-pasting. That's our differentiator."

**Verdict: needed, but not a differentiator.** It is table stakes.

- Taplio, Supergrow, AuthoredUp, Buffer, Typefully, Hootsuite and every indie "commits → posts" tool already post or schedule directly.
- LinkedIn posting to a member's own profile is a free, self-serve API product ("Share on LinkedIn", `w_member_social`). Anyone can add it in a day, so it cannot be a moat.
- X posting now costs money: pay-per-use, about $0.015 per post and about $0.20 per post with a link. The free tier closed to new developers on 2026-02-06.

So we should build direct posting, because copy-paste friction is real and kills completion. But we should not sell the product on it.

## 2. Competitor map

| Tool | Price (approx.) | Solves | Main complaint |
|---|---|---|---|
| Taplio | $39 (no AI) / $65+ with AI | Writing, scheduling, CRM, viral-post library | Generic output needs 15–30 min of editing; billing/cancellation (Trustpilot ~2.1) |
| Supergrow | $19 / $39 | Cheap AI writing + scheduling | Generic AI voice |
| AuthoredUp | $19.95 | Formatting, preview, analytics | Weak or no AI writing |
| Kleo | ~$99 | Coaching + writing | Price; Chrome extension shut down in 2026 |
| Scripe, 2PR | varies | Voice notes / thoughts → posts | Still needs you to have the thought |
| buildlog, BuiltPublic, Trace, LaunchLogs, Socialfox | ~$15 | GitHub commits → posts | Crowded, no visible traction; commit summaries are dull |
| Human ghostwriters | $1–5k/month | Interview you, find the story, write | Price |

Pattern: **AI writing is a commodity at $19/month. Scheduling is a commodity. Commit-to-post is crowded.**
Only human ghostwriters solve the hard part, and they charge 50–250× more.

## 3. The pain point nobody's tool solves

What changed in 2026: LinkedIn now distributes generic posts less.

- MagicPost's study compared each post with its own author's average. Posts with no concrete detail and no lived experience ran 13% below average from April to July 2026, and 23% below since.
- Using ChatGPT did not hurt reach by itself. **The penalty tracks the missing specifics, not the use of AI.**
- LinkedIn added an "AI slop" flag. Other reach-drop figures (30–47%) circulate, but they are unverified.

So the real problem is not "writing takes time". It is this:

> **"I don't have anything specific to say, so the AI writes generic text, and generic text now gets buried."**

Today's tools make this worse: they produce *more* generic text, faster.
Ghostwriters solve it by interviewing the client and pulling out the real story, the number and the thing that broke. That interview step is what people pay $1–5k for, and **no $19 tool does it**.

That is hard to build (it needs good questions, memory of the user's work and stories, and a strict "no unsupported claims" writer). Being hard is the point: it is what makes it worth paying for.

## 4. Brutally honest assessment

**Real:**
- People already pay $19–99/month for this category. Demand is proven.
- The reach penalty for generic posts is documented, and "my AI posts sound like AI" is the top complaint across every tool.
- Our Slop Score already *detects* the problem. It is a free hook that matches the pain exactly.

**Weak or unproven:**
- Our current product (paste posts → get 3 posts) is the commodity. It competes with Supergrow at $19 with fewer features. **As-is, it will not win paid subscriptions.**
- Developers have low willingness to pay. Founders and consultants who sell through LinkedIn pay; engineers mostly don't.
- Virality: no documented case of a roast or score card turning into meaningful revenue for a tool like this. The roast can bring visitors. It does not prove anyone will pay.
- **Deadline reality:** payments are still blocked by Razorpay/Dodo KYC. No product change fixes that. Revenue by 12-07..10 depends on checkout going live plus the founder doing direct outreach, not on features.

## 5. Proposed wedge: "the red pen that finds your story"

One flow, one screen at a time, no copy-paste:

1. **Paste your draft** (or nothing): it gets a Slop Score with red-pen marks. This is the free viral hook we already have.
2. **"Fix it"**: instead of rewriting blindly, ask 2–3 sharp interview questions tied to the weak spots, e.g. "You wrote 'improved performance'. By how much, and what was slow?" The user answers in one line each, or by voice.
3. **Rewrite with only their facts**: the red-pen marks resolve into their specifics. Nothing gets invented, and every claim traces to an answer.
4. **Post to LinkedIn in one click** (OAuth, Share on LinkedIn). Then X, which costs money per post, for paid users only.

Paid tier (to decide): unlimited fixes, a story bank that remembers your answers and past wins and suggests what to post next, scheduling, and (later) reach analytics. Analytics needs LinkedIn's Member Post Analytics API, which is gated behind Community Management approval, so it is not in the MVP.

Why this can win: it is the only flow that attacks *why* posts get buried (missing specifics). The score proves the problem in 5 seconds, and the fix is visibly better, not just different.

## 6. Validation before building beyond 2 days

- 10 conversations: founders and consultants who post on LinkedIn at least weekly. Ask: what did your last post cost you (time), what made it generic, have you paid for a tool, and why did you stop.
- Fake-door test on the live site: a "Fix it with my real details → $X/month" button. Count clicks per roast.
- Kill criterion: fewer than 3 of 10 interviewees say they would pay, or a fake-door click rate under ~2% of roasts.

## 7. UI: why the current page feels cluttered, and the rule going forward

Current `/`: header → roaster → studio (orange style) → problem → how-it-works → pricing → FAQ → footer. It has two visual languages and six jobs on one page.

Principles (these match what Linear, Typefully and Stripe Checkout do):
- **One job per screen.** The homepage does one thing: paste → score. Everything else appears progressively, *after* the user acts.
- **One visual language.** Red pen on paper everywhere, including the OG card and `/r`. The orange Studio style goes.
- **The output is the UI.** The marked-up post *is* the result, not a dashboard around it.
- **One primary action per state:** Roast it → Fix it → Post it.
- Pricing and FAQ move to `/pricing`; the problem and how-it-works sections are cut (the roast demonstrates them).

Stitch: its MCP server failed to connect this session. Its useful output is a `DESIGN.md` (colours, type, spacing, components, do's and don'ts), and we can write one from the existing red-pen spec (`docs/mvp/02_SLOP_SCORE_SPEC.md` §8) and keep it in the repo, so the agents build consistently.

## 8. Two-day MVP plan (if approved)

Day 1: `DESIGN.md`; homepage reduced to one flow; "Fix it" interview step (prompt in `lib/prompts/`, tests first for the claim-tracing rule); fake-door paid button.
Day 2: LinkedIn OAuth + post (needs the founder to create a LinkedIn developer app, which must be linked to a LinkedIn Company Page that the founder verifies as admin); encrypted session cookie for the token; `/pricing` page; prod smoke test.
Not in the MVP: X posting, scheduling, analytics, story-bank memory.

## Sources
- Competitors and pricing: [AuthoredUp – Taplio alternatives](https://authoredup.com/blog/taplio-alternatives), [Minerva33 comparison](https://minerva33.com/en/blog/best-ai-linkedin-tools-2026), [ConnectSafely guide](https://connectsafely.ai/articles/linkedin-content-automation-tools-guide-2026), [Okara](https://okara.ai/blog/taplio-alternatives)
- Complaints: [ContentIn – Taplio reviews](https://contentin.io/blog/taplio-reviews/), [Trustpilot – Taplio](https://ca.trustpilot.com/review/taplio.com), [Product Hunt – Taplio](https://Producthunt.com/products/taplio/reviews), [G2](https://www.g2.com/products/Taplio/reviews)
- Reach and AI content: [MagicPost study](https://magicpost.in/studies/linkedin-ai-slop), [Depost](https://depost.ai/blog/linkedin-ai-slop), [Fluxary](https://fluxary.app/blog/linkedin-ai-slop-crackdown-how-to-publish-2026), [Fortune](https://fortune.com/2026/10/06/ai-slop-marketing-ghostwriter-copy/)
- LinkedIn API: [Outstand – LinkedIn API pricing](https://www.outstand.so/blog/linkedin-api-pricing), [PostEverywhere](https://posteverywhere.ai/blog/schedule-linkedin-posts-api), [Microsoft Learn – Increasing access](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access), [PPC Land – Member Post Analytics API](https://ppc.land/linkedin-enables-third-party-analytics-access-with-new-member-post-api/)
- X API: [Outstand – X API pricing](https://www.outstand.so/blog/x-api-pricing), [bundle.social](https://bundle.social/blog/x-api-pricing-2026-costs-limits)
- Commit-to-post tools: [buildlog](https://github.com/spinsirr/buildlog), [BuiltPublic](https://www.producthunt.com/products/builtpublic), [Trace](https://www.producthunt.com/products/trace-29), [LaunchLogs](https://www.indiehackers.com/post/i-just-launched-launchlogs-a-simple-tool-that-turns-your-github-commits-into-daily-build-in-public-updates-6080b784b5)
- Interview-based tools: [Scripe / Hooked AI listings](https://alternativeto.net/software/hooked-ai/about), [Rethoric (YC)](https://www.ycombinator.com/launches/Kz4-rethoric-founder-led-content-as-a-service)
- Stitch: [Google – DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/), [Google – Stitch](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/)
