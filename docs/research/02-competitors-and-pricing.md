# 02 - Competitors and Pricing (research date: 2026-12-04)

Method: WebFetch of official pricing pages plus WebSearch for reviews. Legend: [V] = read on the vendor's own page today; [3P] = third-party/secondhand, possibly from a competitor's blog (biased); [U] = unverified/conflicting. No INR pricing was shown on any vendor page I fetched; all prices are USD unless noted. INR conversions below are my assumption (about Rs 85-90 per USD; check the live rate).

## 1. Competitor table

| Tool | Target user | Core feature | Voice / personalization | Pricing (USD) | Free trial |
|---|---|---|---|---|---|
| Taplio | LinkedIn creators, marketers, sales | Scheduling, AI posts, comment/reply engine, lead tools | Not detailed on pricing page; credit-based AI (250 AI + 500 comment credits on one tier, unlimited on Pro) [V]. Reviewers say it does not learn your voice [3P] | Starter $39, Growth $69, Pro $199 /mo [V]; annual price unclear [U] | 7 days (full Pro access), 30-day refund [V] |
| Supergrow | Creators, execs, marketing teams (LinkedIn) | "Content DNA" posts, PostCast AI interview (15 min -> 3-5 posts), repurposing, scheduling, MCP | Content DNA + your own answers; custom writing style [V] | Pro $39/mo or $31/mo yearly; Teams $199 / $189 yearly (5 accounts) [V]. BF50 code ended 5 Dec [V] | 7 days, no commitment [V] |
| AuthoredUp | LinkedIn creators wanting a better editor | Formatting/preview editor, analytics, drafts | "Coauthor" AI assistant, 50 credits included; extra 200 credits for $15 [V] | Individual $19.95/mo or $199.50/yr; Business from $44.85/mo (3 profiles) [V] | 14 days, no card [V] |
| Typefully | X (and LinkedIn, Threads, Bluesky) writers | Clean editor, scheduling, analytics, MCP | AI on paid plans; details not fetched | [U] Pricing page did not render. Third parties disagree (Free; $8/$10/$19/$39 tiers; one Oct-2026 post says Creator $99/yr) [3P]. Check typefully.com/pricing | [U] sources conflict |
| Hypefury | X-first creators, also LinkedIn/others | Scheduling, auto-plug, auto-retweet, Engagement Builder, IG auto-DM | AI posts per month quota (20 / 300 / 1,000) [V] | Flexible $6 per platform/mo; Creator $19 ($190/yr); Pro $39 ($390/yr) [V] | 7 days Creator, no card [V] |
| Tweet Hunter | X creators and founders | 12M+ viral tweet library, AI writer, X CRM, auto-DM | "Custom trained AI" only on top tier [V] | Discover $29, Grow $49, Enterprise $199 (page ambiguous: "199"/"200") /mo [V] | 7 days [V] |
| EasyGen | LinkedIn creators | AI LinkedIn posts/carousels | Not verified | [U] easygen.io/pricing returned 404; not researched further | [U] |
| ContentIn | LinkedIn creators, ghostwriters, agencies | Ghostwriter drafts, scheduling, lead analytics, MCP agent publishing | Learns from your own posts (Growth); custom AI instructions and knowledge-doc upload (Pro) [V] | Growth $39 ($31 annual); Pro $59 ($48 annual); Agents $29 / $49 per profile; iPhone app $14.99/mo [V] | 7 days, card required [V] |
| Kleo | LinkedIn creators/founders | Inspiration board of proven posts, adapt structure, planner, engagement inbox | Connect LinkedIn profile + expertise, style, existing content [V]; method unexplained | [U] Most 3P sources say $99/mo (annual ~$79/mo); one outlier says $49 [3P]. Official page lists no price | [U] "free account, no card" on homepage; other sources say no trial |
| Postwise | X and LinkedIn creators | AI posts (GhostWriter), scheduling, analytics | 3 custom AI voices on Basic; "custom AI training" on Unlimited [V] | Basic $37, Boss $59, Unlimited $97 /mo; 20% off annual [V] | 7 days, no card; 30-day refund [V] |
| Jasper | Marketing teams | General marketing copy | Brand Voice: 2 on Pro, unlimited on Business; analyzes your content's tone [V] | Pro $69/seat/mo ($59 annual); Business custom [V] | 7 days [V] |
| Copy.ai | GTM/sales teams | Workflow automation | Brand Voice listed, no details [V] | Chat $29/mo ($24 annual); Growth $1,000/mo+ [V] | "Try for free", terms not stated [V] |

### Developer-specific / build-in-public tools (all small, early-stage; pricing mostly unverified)
- commitpost: open-source CLI (MIT, npm), turns git commits into posts using your Claude API key and a one-time writing-sample "tone profile"; also makes a code-image cover. Free + your own API cost. https://dev.to/vsimke/i-built-a-cli-that-turns-your-git-commits-into-social-media-posts-4573
- BuiltPublic: connects GitHub commits/PRs, posts for X/LinkedIn; Product Hunt shows "Free Options", 20 upvotes, no reviews. https://www.producthunt.com/products/builtpublic
- buildlog: daily commits/changed files -> editable LinkedIn draft. https://peerlist.io/nikitafa3sch/project/buildlog--turn-commits-into-linkedin-posts (page returned 403 to me; description from search snippet only) [U]
- Push to Post / Push to Draft (templates, hashtag control), Smash Landing, Socialfox, Trace (launch + weekly build-in-public), n8n workflow template using Gemini. https://www.producthunt.com/p/devpulse/push-to-post , https://www.indiehackers.com/product/smash-landing , https://www.producthunt.com/p/socialfox-build-in-public-effortlessly/socialfox , https://n8n.io/workflows/12131 [U on pricing/quality]
- Claude/agent "skills" for technical LinkedIn writing (free prompts): https://skills.sh/jonathimer/devmarketing-skills/linkedin-technical , https://mcpmarket.com/tools/skills/linkedin-technical-authority-writer
- Observation: the dev tools only read commit messages/diffs (what you shipped). None I found ingest architecture notes, ADRs, READMEs, learning notes, AND learn your style from past posts together. Absence from search is not proof; I only ran a handful of queries.

## 2. Complaints (with sources)
- Taplio, Product Hunt (4.1/5, 14 reviews): "too expensive for the value", "the AI output was often irrelevant", slow loading, no weekend support, "doesn't have a free plan with just the essential features"; complaint tags: expensive pricing (4), inefficient AI credit use (2). https://www.producthunt.com/products/taplio/reviews
- Taplio, third-party (Kleo blog, a competitor, so biased): output "robotic and require heavy editing", doesn't learn your voice, Starter at $39 has zero AI credits, 250 credits burn fast. https://www.kleo.so/blog/taplio-review . Also reported: G2 about 3.9, Trustpilot about 2.1 with billing/cancellation complaints [3P, unverified numbers]: https://www.g2.com/products/Taplio/reviews , https://ca.trustpilot.com/review/taplio.com
- Taplio style training "reduces but does not eliminate generic GPT phrasing" and "15-30 min editing per draft": secondhand claims on https://contentin.io/blog/taplio-reviews/ and https://ligosocial.com/blog/taplio-reviews-vs-ligo-2025-user-sentiment-analysis-and-comparison (both competitors; I found no primary Reddit thread).
- Reddit general sentiment: criticism targets unedited generic AI output; posts get called out when authors paste raw output. Source is a roundup, not a thread: https://wildandfreetools.com/blog/reddit-best-ai-linkedin-post-generator-2026/ [3P]
- Hypefury: G2 4.7/5 (21 reviews), no negatives listed on G2; third parties say X-focused, LinkedIn only on higher plan, pricey for advanced features. https://www.g2.com/products/Hypefury/reviews , https://www.capterra.com/p/211613/Hypefury/reviews/
- Tweet Hunter: "pricey for casual users", learning curve, slow analytics (single Google Groups review). https://groups.google.com/g/thatsworthreviewing/c/AvjJv3zF8Jc
- Kleo: original Chrome extension shut down by LinkedIn in early 2026 (third-party claim); price jump to ~$99/mo. https://magicpost.in/blog/kleo-review [3P/U]
- Supergrow, Postwise, EasyGen, ContentIn, Jasper: I found no primary complaint text; not claiming any.
- Auto-DM/bulk engagement features carry LinkedIn account-risk warnings [3P via Kleo blog above].

## 3. Answers

### 3.1 The gap for technical creators
Evidence-supported (with the caveats above):
1. Price floor is high for India. Mainstream LinkedIn AI tools start at $19-39/mo and the useful AI tier is $39-69 (Taplio Growth $69, ContentIn $39, Supergrow $39, Kleo ~$99 [U]). At roughly Rs 85-90/USD that is about Rs 3,300-6,000/mo. No vendor page showed INR or regional pricing.
2. Everyone is built for marketers: engagement pods, viral-post libraries, lead gen, DMs, carousels. None advertise engineer-specific inputs.
3. Knowledge ingestion is thin. Voice tools learn style from past posts (ContentIn, Kleo, Supergrow's interview). Only ContentIn Pro lists knowledge-doc upload. Dev tools read commits only. None found that combine: style from samples + facts from repo/README/notes/PRs + technical accuracy checking.
4. Credit anxiety: Taplio and AuthoredUp meter AI credits; per-post quotas push users to ration.
5. Subscriptions for people who post 3-5 times a week or in bursts (job hunting, launches). A one-time or pay-per-pack option is absent from every vendor above (I saw none).
6. Opportunity: open-source CLI commitpost shows developers want this but only as a DIY tool needing their own API key; a hosted, voice-aware version is the paid wedge.

Unverified hypothesis: engineers distrust "AI slop" more than marketers; validate with 5-10 interviews before leaning on it.

### 3.2 Price ladder (proposal; validate with 5 paying customers)
Anchors: Taplio $39-69, ContentIn $39, Supergrow $39, AuthoredUp $19.95, Hypefury Creator $19, Postwise $37. Rs figures are assumed at about Rs 88/USD.

| Offer | USD | INR | Notes |
|---|---|---|---|
| Free sample | $0 | Rs 0 | 3 posts, watermark-free but no repo ingestion limits beyond 1 repo; proves voice match |
| Starter pack (one-time, no expiry) | $9 | Rs 799 | 30 generations; fastest path to first revenue, no recurring-billing friction |
| Builder pack (one-time) | $19 | Rs 1,499 | 100 generations + 3 voice profiles/repos |
| Monthly | $12 | Rs 999 | Unlimited-ish (fair use), under every competitor's AI tier; about 1/3 of Taplio Growth, 60% of AuthoredUp |
| Annual | $99 | Rs 7,999 | about 2 months free |
| Launch lifetime deal (cap first 50-100 buyers) | $49 | Rs 3,999 | Roughly 4 months of monthly plan; cash now. Risk: fair-use cap and LLM cost must be bounded; don't offer true unlimited |

Justification: undercuts every verified competitor AI tier by 3-6x, lands under Rs 1,000 for India, and the one-time packs remove the subscription objection that no competitor addresses (as far as I found). Check Razorpay/Gumroad/Stripe-India fees and per-generation LLM cost before fixing numbers; margins are unmodeled here.

### 3.3 Positioning lines (not "SaaS")
1. "Your commits already say what you built. BrandOS writes the post in your voice."
2. "LinkedIn posts that sound like your PR descriptions, not a marketing intern."
3. "Point it at your repo and notes. Get posts that are technically right and unmistakably you."

Alternate hooks: "Stop editing ChatGPT's LinkedIn voice into yours." / "Rs 999/mo, not $69."

## 4. Open items to verify
- Typefully current plans (page did not render); Kleo official price; EasyGen (page 404, not covered); Supergrow/Postwise/Jasper user complaints; any INR/regional pricing from competitors; real G2 review text for Taplio (page not fetched directly).
- Run the 'GitHub-ingest + voice' gap check with 5+ more queries (Product Hunt "devrel", "changelog to LinkedIn") before claiming nobody does it.

## Sources
Vendor pages: https://taplio.com/pricing , https://supergrow.ai/pricing , https://authoredup.com/pricing , https://hypefury.com/pricing , https://tweethunter.io/pricing , https://www.postwise.ai/pricing , https://contentin.io/pricing , https://www.jasper.ai/pricing , https://www.copy.ai/prices , https://www.kleo.so
Others as linked inline above; Typefully price search results: https://opentweet.io/blog/typefully-pricing-2026 , https://socialrails.com/blog/typefully-pricing ; Kleo price search: https://connectsafely.ai/articles/kleo-review-linkedin-content-tool-2026 , https://socialrails.com/blog/kleo-pricing , https://creatoreconomytools.com/tool/kleo
