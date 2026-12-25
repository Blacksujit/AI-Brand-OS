# Does LinkedIn penalize generic or AI-generated posts? (2025-2026)

Grading key used throughout: **[PRIMARY]** = LinkedIn's own words (newsroom, engineering, named exec on record) or a peer-reviewed/arXiv paper by LinkedIn staff; **[INDEPENDENT DATA]** = third-party dataset with stated method (academic or journalist-verifiable); **[VENDOR]** = study or claim by a company selling LinkedIn writing tools or AI detectors (method may be stated but has a commercial interest); **[UNSOURCED]** = number repeated with no traceable origin.

Research date: 2026-12-18. About 20 searches and fetches. Forbes was blocked (HTTP 403), and the van der Blom report itself was not reached. Those gaps are noted below.

## 1. What has LinkedIn officially said?

### Takeaway
LinkedIn has officially said, in 2026, that it demotes *generic, low-effort, AI-generated-sounding* content **outside the author's own network**. It has also said explicitly that using AI to help write is allowed if the post carries the author's own voice and perspective. LinkedIn has never published a reach-penalty percentage for AI use. Its only published numbers are a 94% generic-content detection rate in "initial testing", more than 1M clicks on the "Seems like AI slop" button, and roughly 40% fewer views on content classified as slop. That last figure is a feed-side number, not a per-creator reach penalty.

### Cited Findings
- **[PRIMARY] March 6, 2026.** "Meet the humans that help shape LinkedIn's feed" (Laura Lorenzetti, originally on LinkedIn on March 5, 2026). LinkedIn has "over 150 editors and creator managers" across 12 countries and 7 languages. The post presents human editorial judgment as a counterweight to "an era of undifferentiated AI content" and says editors help validate "which topics and voices get surfaced". It gives no ranking mechanics or numbers. — [LinkedIn Pressroom](https://news.linkedin.com/2026/HumansHelpingShapeLinkedInsFeed)
- **[PRIMARY] March 12, 2026.** "How LinkedIn Is Improving the Feed…" Quotes: "People come to LinkedIn to hear from real professionals, not automated scripts and content." "We're reducing recycled and click-driven posts to make the Feed feel more useful." "We're upgrading how the Feed ranks content using larger sequence models, known as Generative Recommenders." This post does **not** mention AI-generated content directly and gives no reach figures. — [LinkedIn Pressroom](https://news.linkedin.com/2026/ImprovingTheFeed)
- **[PRIMARY] May 20, 2026** (Laura Lorenzetti; republished in the Pressroom on June 4, 2026). "Keeping conversations real on LinkedIn":
  - Defines AI slop as "low-effort, AI-generated content that may sound polished on the surface."
  - "In our initial testing, we're correctly identifying generic content 94% of the time."
  - Such content is "less likely to be widely distributed beyond a person's immediate network," and users should see "less of it from outside your network in your feed."
  - "It's ok to use AI to help you write, but your posts and comments need to represent your voice and your perspectives."
  - Also targets automated comments made at scale.
  - [LinkedIn Pressroom](https://news.linkedin.com/2026/keeping-conversations-real-on-linkedin)
- **[PRIMARY via journalism] July 30, 2026.** LinkedIn added a "Seems like AI slop" option to the post menu. CPO Hari Srinivasan, on record: "AI slop is a top priority for all of us. We really care about this." He called the button "one of several measures" and a "source of signal" for tuning its models. Other details:
  - New classifiers target "suggested content recommendations from outside your network".
  - LinkedIn will begin "privately flagging in users' dashboards" when someone seems inauthentic because of heavy AI use.
  - The "enhance your post" AI writing feature is being removed and replaced by a proofreading tool that keeps the user's voice.
  - LinkedIn blocks "hundreds of thousands" of automated comment attempts daily.
  - [TechCrunch, Sarah Perez](https://techcrunch.com/2026/07/30/linkedin-adds-a-button-to-report-ai-generated-slop/)
- **[PRIMARY via journalism] August 25, 2026.** Fortune, paraphrasing a Srinivasan LinkedIn post, reports more than 1 million clicks on the button in its first two weeks. Members also see "40% fewer views on content the platform classified as AI slop" compared with a few weeks earlier. Fortune does not say how slop is classified. — [Fortune, Sasha Rogelberg](https://fortune.com/2026/08/25/1-million-people-clicked-linkedin-ai-slop/). Corroborated by [Entrepreneur](https://entrepreneur.com/business-news/over-a-million-linkedin-users-have-pressed-an-ai-slop-button-in-two-weeks) and [Cybernews](https://cybernews.com/ai-news/linkedin-ai-slop-button-clicked-million-times/).
- Srinivasan said slop "is hard to define and the definition changes." That quote comes via a secondary blog. A search summary of press coverage says the CPO indicated LinkedIn will not penalize users simply for using AI, but I did not see that verbatim in a primary article. — [yoursocialstrategy.co (Aug 29, 2026)](https://yoursocialstrategy.co/blog/linkedin-ai-slop-button-what-it-actually-penalizes)
- **[PRIMARY, engineering] 360Brew.** arXiv:2501.16450, "360Brew: A Decoder-only Foundation Model for Personalized Ranking and Recommendation". The authors are LinkedIn's Foundation AI Technologies team. v1 was submitted on January 27, 2025, then withdrawn on a licensing issue. v4 was posted on August 23, 2025.
  - The model has 150B parameters and is trained on first-party LinkedIn data. The paper says it handles 30+ predictive tasks with offline metrics "comparable to or exceeding" production systems.
  - It is a general ranking model. The paper says nothing about AI-content detection or penalties.
  - Sources conflict on the base model: one says LLaMA 3, another Mixtral 8x22B.
  - [arXiv](https://arxiv.org/abs/2501.16450); [AI Engineer World's Fair 2025 talk](https://www.ai.engineer/talks/U0S6CfzAY5c-360brew-llm-based-personalized-ranking)
- **[PRIMARY, engineering] March 12, 2026.** Feed rebuild around a Generative Recommender sequence model (engineering post attributed to Hristo Danchev). — [PPC Land summary](https://ppc.land/linkedin-rebuilds-its-feed-from-scratch-with-llms-and-gpu-powered-ranking/); [ZenML summary](https://www.zenml.io/llmops-database/next-generation-feed-ranking-with-llms-and-sequential-transformers)

### Inferences
- The officially stated mechanism has three parts:
  1. A classifier for *generic/low-effort* content, not an "AI detector".
  2. It applies to **out-of-network** distribution (suggested posts). Reach to one's own connections is not described as affected.
  3. It is trained in part on user reports from the slop button.
- "AI-written" and "generic" are conflated in LinkedIn's own language ("AI-generated content that may sound polished"). In practice the target is content with no perspective, whoever or whatever wrote it.
- Removing LinkedIn's own AI rewriter is a strong signal of product direction toward "your voice, proofread". That direction matches a voice-preserving tool, not a "make it sound polished" tool.

### Gaps
- I could not reach the original Srinivasan LinkedIn post with the 1M and 40% figures. They are known only through journalist paraphrase.
- LinkedIn has given no definition of "generic" beyond the prose above. There is no published false-positive rate (only "94% correct" in initial testing) and no information on what the private dashboard flag shows.
- I did not find the primary engineering post on the March 2026 Generative Recommender. Only summaries were found.

## 2. What independent data exists?

### Takeaway
There are two kinds of data, and they measure different things. **Prevalence studies** from detector vendors (Originality.ai, Pangram) say 41-81% of long LinkedIn posts look AI-written. **Performance studies** split three ways:
- A large CMU/Stanford academic study finds AI-assisted posts get *more* engagement, mostly because they are longer and carry fewer links.
- Originality.ai (vendor) finds mixed or negative engagement.
- MagicPost (vendor) finds that *generic* posts lose reach and that this loss grew after July 27, 2026. In that study the AI-like score adds little once genericness is controlled for.

No study has access to LinkedIn's true impression data at platform scale.

### Cited Findings
- **[VENDOR, method disclosed] MagicPost, "LinkedIn AI Slop: What Actually Loses Reach in 2026"** (Naïlé Titah, October 5, 2026). — [MagicPost study](https://magicpost.in/studies/linkedin-ai-slop)
  - **Sample:** 40,937 public posts from 660 creators tracked by MagicPost, mostly its own users. Posts are in English or French, text or image, 40-400 words. Company pages and accounts with fewer than 100 followers are excluded. The split is 11,612 posts from June-September 2025, 19,404 from April 1-July 26, 2026, and 9,921 from July 27-September 27, 2026.
  - **Metric:** impressions compared with the creator's own average post (log scale, ±30 days). The collection method for impressions is not explained.
  - **Labeling:** an LLM judge (gpt-5.4-mini) answered two questions about each post: does it contain a concrete checkable detail, and does it tell a lived experience? It also gave 0-100 scores for how generic and how AI-like the post is.
  - **Results** (reach compared with the creator's own average; the random control landed at 0% / 0% / -1%):

    | Post type | Summer 2025 | Apr-Jul 26, 2026 | Since Jul 27, 2026 |
    |---|---|---|---|
    | No detail and no lived experience | -10% | -13% | -23% |
    | Both detail and lived experience | +11% | +10% | +15% |

  - **Generic vs AI-like, compared like for like:**
    - Generic score: about -22% before July 27 and -20% after, per 30 points.
    - AI-like score: about -9% before and between -10% and +2% after (not significant).
    - AI phrasing such as "It's not X, it's Y": about -4% before, with no extra cost after.
  - **Robustness:** a second judge (Claude Sonnet 5) on 10,072 posts found -11% where the first judge found -18%, so the direction holds but the size is uncertain. Generic and AI-like scores correlate at 0.80-0.85. There were no human raters and only 9 weeks of data after the change.
  - The study claims no causal mechanism. It has no conflicts-of-interest statement, and MagicPost sells LinkedIn writing tools.
- **[INDEPENDENT DATA, academic] CMU + Stanford, "AI writing on social media is associated with greater engagement and productivity."** Only reported via Unite.AI (November 30, 2026). The cited arXiv link (https://arxiv.org/pdf/2611.35492) was not verified. — [Unite.AI](https://unite.ai/why-ai-slop-beats-humans-for-engagement-on-linkedin)
  - **Sample:** 995,629 public LinkedIn posts from 420,288 authors. 44,936 authors were followed over time.
  - **Labeling:** the EditLens detector scored AI involvement from 0 to 1.
  - **Results:** the same author's AI-assisted posts got more comments and reactions. Authors who increased AI use got +5.6% engagement per post, posted 10.7% more often, and wrote 6.8% longer posts.
  - **Confounders:** AI-assisted posts were on average 273 words longer, had fewer external links and had more explicit calls to action. The researchers attribute most of the gain to length and fewer links.
  - **Limits:** engagement only, with no reach or impressions. The study cannot rule out bot engagement. The data period is not stated in the coverage.
- **[VENDOR, AI-detector] Originality.ai.** — [Originality.ai engagement study](https://originality.ai/blog/linkedin-ai-study-engagement); [Originality.ai 2024 study](https://originality.ai/blog/ai-content-published-linkedin)
  - **2024:** 2,726 posts over 100 words, December 2022-October 2024. "Likely AI" posts got 45% less engagement.
  - **2025:** 99 "influential voices" across 11 industries, with mixed results by sector. AI posts did +75% better in leadership/inspiration and +7% in tech/AI. Human posts won in innovation, marketing and healthcare. The study reported a 53.7% "Likely AI" rate, but secondary coverage says 61%, which conflicts.
  - **July 2026:** 5,000 posts found through search, with 81.2% classed "Likely AI". No engagement results were published.
  - Originality.ai sells AI detection. Its labels are probabilistic.
- **[VENDOR, AI-detector] Pangram Labs, April-June 2026.** — [Gizmodo](https://gizmodo.com/a-study-tried-to-quantify-how-many-linkedin-posts-are-100-ai-its-a-lot-2000784412); [404 Media](https://404media.co/linkedin-and-x-are-flooded-with-ai-spam-browsing-data-suggests); [The Decoder](https://the-decoder.com/linkedin-is-the-undisputed-king-of-long-form-ai-slop-according-to-a-study-spanning-five-platforms/?cmpscreencustom=1)
  - **Sample:** about 1M posts that its Chrome-extension users saw on LinkedIn, X, Reddit, Medium and Substack.
  - **Findings:** 41% of LinkedIn long-form posts (250+ words) were flagged as fully AI-generated, against 30% of shorter LinkedIn posts. LinkedIn made up about a third of the scanned content but nearly two-thirds of all AI-flagged content.
  - **Method:** Pangram claims a 0.01% false-positive rate, and its CEO calls the figures a "lower bound".
  - **Limits:** this is a prevalence study only, with no reach data, and a vendor detector.
- **[INDEPENDENT-ish, consultant] Richard van der Blom, Algorithm InSights 2025** (October 2025). Secondary coverage reports average reach down 47%, engagement down 39% and follower growth down 42% between February and September 2025. — [Siècle Digital (Nov 3, 2025)](https://siecledigital.fr/2025/11/03/pourquoi-les-publications-linkedin-font-de-moins-en-moins-de-vues-et-ce-que-lalgorithme-change/); [Leptidigital](https://www.leptidigital.fr/reseaux-sociaux/reach-organique-linkedin-effondrement-85145/)
  - Another summary of the same report gives 1.8M posts analyzed, with views -50%, engagement -25% and follower growth -59%. It also says company pages reach about 1.6% of followers and personal profiles get 561% more reach. The two summaries disagree. — [WrittenlyHub](https://www.writtenlyhub.com/news/linkedin-engagement-down-50-algorithm-insights-report-2025)
  - Van der Blom is a LinkedIn consultant who sells training, so this is not neutral. None of the coverage I found attributes the decline to AI content.
- **[UNVERIFIED] Forbes (Jodie Cook, November 26, 2026), "7 LinkedIn Algorithm Secrets Uncovered By Studying 1.3 Million Posts".** A search snippet attributes to it a 30-40% reach cut for fully AI-written posts, about 10% when a human adds the story, and an 18.8% median reach drop for posts with external links. The page returned 403, so I could not verify who ran the study or how. — [Forbes](https://www.forbes.com/sites/jodiecook/2026/11/26/7-linkedin-algorithm-secrets-uncovered-by-studying-13-million-posts/)

### Inferences
- The only performance studies with disclosed methods disagree on the sign of the "AI effect":
  - CMU/Stanford finds AI is associated with more engagement.
  - Originality.ai 2024 finds AI is associated with less engagement.
  - MagicPost finds AI-likeness is weak or not significant once genericness is controlled for.
- This pattern is consistent with **genericness, not AI authorship, being what costs reach**.
- Every study uses an AI detector or LLM judge as ground truth. Detector error and human writers drifting toward AI-style vocabulary add noise in all of them.

### Gaps
- The CMU/Stanford paper was not read directly, and its arXiv ID was not checked.
- The van der Blom 2025 report was not read directly. The numbers conflict between summaries. I did not find a 2026 edition.
- The Forbes 1.3M-post study's author, method and data source are unknown.
- No study uses human-labeled ground truth at scale.

## 3. Which widely repeated claims have no primary source?

### Takeaway
"LinkedIn penalizes AI posts by 30-47%" is a mix of three unrelated numbers:
- LinkedIn's **40% fewer slop views** is a feed-level outcome.
- The **47% overall reach decline** comes from van der Blom and AuthoredUp. It is not AI-specific.
- An **unverified Forbes/1.3M-post 30-40% figure**.

The "AI slop flag" is real (a user-facing button since July 30, 2026), but the idea that a flag cuts a post's reach by X% has no primary source.

### Cited Findings
- **"40% AI reach penalty".** LinkedIn's figure is that members see about 40% fewer views on content classified as slop. That is a feed-side reduction, not a per-post or per-creator penalty for AI use. — [Fortune, Aug 25, 2026](https://fortune.com/2026/08/25/1-million-people-clicked-linkedin-ai-slop/)
  - A practitioner blog says this was reworded into "AI-assisted posts lose 40% of reach" within about six days. It calls that "a number nobody at LinkedIn published". [VENDOR/blog, no links for the claim] — [yoursocialstrategy.co](https://yoursocialstrategy.co/blog/linkedin-ai-slop-button-what-it-actually-penalizes)
- **"47% reach drop".** SEJ (August 19, 2026) cites AuthoredUp: "organic reach is down 47% year-over-year since the platform rebuilt its feed ranking around 360Brew". SEJ gives no sample or method, and its own text uses both "50%" and "47%". It ties the drop to the ranking change, not to AI. — [Search Engine Journal](https://www.searchenginejournal.com/clicks-are-down-42-linkedin-reach-down-47-but-youre-raging-at-the-wrong-target/585862/)
  - The French press attributes a 47% figure (February-September 2025) to van der Blom's report. Both "47%" figures are about *all* posts, not AI posts. — [Siècle Digital](https://siecledigital.fr/2025/11/03/pourquoi-les-publications-linkedin-font-de-moins-en-moins-de-vues-et-ce-que-lalgorithme-change/)
- **"AI posts are restricted to first-degree connections".** One vendor blog asserts this. LinkedIn's own wording is softer: "less likely to be widely distributed beyond a person's immediate network". — [SocialNexis](https://socialnexis.com/guides/ai-content-saturation-b2b-linkedin); [LinkedIn](https://news.linkedin.com/2026/keeping-conversations-real-on-linkedin)
- **"LinkedIn detects AI with 94% accuracy".** This is a misquote. LinkedIn said it identifies **generic** content correctly 94% of the time in initial testing. — [LinkedIn](https://news.linkedin.com/2026/keeping-conversations-real-on-linkedin)
- Many vendor blogs (ZoomSphere, Noticed, Liftli, Autoposting.ai, SocialNexis, Commentify) repeat reach percentages without primary sourcing. — [ZoomSphere](https://www.zoomsphere.com/blog/linkedin-algorithm-2026-why-generic-ai-content-kills-your-organic-reach); [Noticed](https://www.noticed.co/blog/is-ai-content-killing-linkedin-reach); [Liftli](https://liftli.ai/blog/does-ai-content-hurt-linkedin-reach)

### Inferences
- Any marketing copy claiming "LinkedIn cuts AI posts by X%" is not supported by a primary source. Plainspoke should not use such a number. The defensible line is: LinkedIn says it shows less generic, low-effort content outside your network, and allows AI help as long as the voice and perspective are yours.

### Gaps
- I could not trace the exact first appearance of the "40% reach penalty" rewording.

## 4. Does reach depend on specifics and lived experience rather than AI use itself?

### Takeaway
On the available evidence, yes, but it is moderate and largely vendor-produced. LinkedIn's own policy targets *generic, perspective-free* content and explicitly allows AI assistance. MagicPost's data, which is a vendor's but has a disclosed method, shows that concrete detail plus lived experience predicts above-average reach. In that data the gap widened after July 27, 2026, while AI-likeness alone has a small or insignificant effect. The academic CMU/Stanford study finds no engagement penalty for AI assistance.

### Cited Findings
- LinkedIn: "It's ok to use AI to help you write, but your posts and comments need to represent your voice and your perspectives." The target is "low-effort … content that may sound polished on the surface." — [LinkedIn Pressroom, May 20 / June 4, 2026](https://news.linkedin.com/2026/keeping-conversations-real-on-linkedin)
- MagicPost results (reach compared with the creator's own average post). — [MagicPost](https://magicpost.in/studies/linkedin-ai-slop)
  - Posts with both concrete detail and lived experience: +15% since July 27, 2026.
  - Posts with neither: -23%.
  - The concrete-detail effect jumped +21% at July 27, the largest of the 24 dates tested.
  - The generic score costs about 20% per 30 points. The AI-like score, controlled the same way, ranges from -10% to +2% (not significant).
- CMU/Stanford: AI-assisted posts get more engagement, largely explained by length and fewer links. — [Unite.AI](https://unite.ai/why-ai-slop-beats-humans-for-engagement-on-linkedin)
- Originality.ai 2025: the sign of the AI effect varies by topic. AI did +75% in leadership/inspiration and lost in marketing and healthcare. — [Originality.ai](https://originality.ai/blog/linkedin-ai-study-engagement)
- LinkedIn replaced its AI "enhance your post" rewriter with a proofreader that keeps the user's voice. — [TechCrunch](https://techcrunch.com/2026/07/30/linkedin-adds-a-button-to-report-ai-generated-slop/)

### Inferences
- This supports a product thesis built on *specific, sourced, first-person* content, not on "humanizing" or evading AI detection. A tool that hides AI tells without adding specifics would target the wrong variable.
- In MagicPost's data, generic and AI-like scores correlate at 0.80-0.85. In practice, unedited AI drafts tend to be generic, so "AI hurts" and "generic hurts" are hard to separate. The cost attaches to genericness.

### Gaps
- No independent (non-vendor) study measures reach, as opposed to engagement, against specificity.
- MagicPost's creators are mostly its own users, so the selection bias is unknown.

## 5. Has reach for creators dropped overall in 2025-2026, regardless of AI?

### Takeaway
Probably yes. Multiple non-LinkedIn sources report large declines in average organic reach and engagement through 2025 into 2026. The figures are roughly -40% to -50% for reach, and they disagree on exact numbers. These are aggregate declines tied to feed changes and competition, not to AI. LinkedIn has published no creator-reach figures.

### Cited Findings
- Van der Blom, Algorithm InSights 2025 (October 2025), from secondary coverage. — [Siècle Digital](https://siecledigital.fr/2025/11/03/pourquoi-les-publications-linkedin-font-de-moins-en-moins-de-vues-et-ce-que-lalgorithme-change/); [WrittenlyHub](https://www.writtenlyhub.com/news/linkedin-engagement-down-50-algorithm-insights-report-2025)
  - Reach -47%, engagement -39% and follower growth -42% (February-September 2025).
  - The alternate summary gives views -50%, engagement -25%, follower growth -59% and 1.8M posts.
- AuthoredUp, via SEJ (August 19, 2026): organic reach -47% year over year, tied to the 360Brew/feed rebuild. No method is given. — [Search Engine Journal](https://www.searchenginejournal.com/clicks-are-down-42-linkedin-reach-down-47-but-youre-raging-at-the-wrong-target/585862/)
- A Social Media Today press release (December 9, 2025) mentions competition surging on LinkedIn. I did not fetch it. — [Social Media Today](https://www.socialmediatoday.com/press-release/20251209-instagram-reels-decline-youtube-views-increase-competition-surges-on-link)
- LinkedIn itself published no reach or engagement figures in its feed-change posts. — [LinkedIn, March 12, 2026](https://news.linkedin.com/2026/ImprovingTheFeed)
- Supply side: Pangram and Originality.ai suggest a large share of long posts are AI-generated (41% and 81% respectively, by different methods). That implies more competition for the same feed slots. — [Gizmodo](https://gizmodo.com/a-study-tried-to-quantify-how-many-linkedin-posts-are-100-ai-its-a-lot-2000784412); [Originality.ai](https://originality.ai/blog/linkedin-ai-study-engagement)

### Inferences
- A creator who sees reach fall in 2025-2026 cannot conclude that AI use caused it. The platform-wide decline is about the same size as the "AI penalty" numbers that get repeated, which likely feeds the misattribution.
- MagicPost's design, which compares each post with the creator's own average, controls for this overall decline. That makes it more informative on the generic-vs-specific question than raw before/after reach claims.

### Gaps
- None of the reach-decline figures come from LinkedIn. The van der Blom method (sample composition, self-reported data) could not be checked first-hand.
- I found no 2026 van der Blom report.
