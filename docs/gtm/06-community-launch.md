# 06 - Community launch drafts

Rules come from research 03 (B.2). Community rules change; read each one's current rules page or sidebar the day you post. Anything not confirmed in research is marked [VERIFY]. You post everything yourself, from your own account, disclosed as the maker. Never ask anyone to upvote. Never post the same text in several places.

Markers: [FILL] real fact only you have; [CONFIRM] must be true for you.

---

## 1. Peerlist Launchpad: Mon 2026-12-14

Rules (research 03): verified profile required; project details must be complete; the launch window opens Monday UTC; top 5 of the week get a backlink; zero tolerance for spam. Sources: https://help.peerlist.io/individual/launchpad/how-to-launch-a-project-on-peerlist-launchpad and https://help.peerlist.io/individual/launchpad/guidelines-faqs . Pages disagreed about window length, so [VERIFY] before the night before. Do not launch on 12-07: payments are not live and the product is not complete.

Prep (night of 12-13): verified profile, 100% project page, 3 real screenshots, a short demo video, links to the card and pack.

**Tagline (under about 60 chars [VERIFY limit])**
Free score for how human your writing sounds

**Description**
BrandOS has two parts. The free Voice Report Card: paste a few of your own posts and get a scorecard image of how human or generic your writing sounds. It only reads text you paste.

The paid part is the Release Content Pack for founders of developer products: send a repo or changelog and five past posts, answer three questions about why you built it, and get 10 LinkedIn and X posts in your voice within 24 hours. I review every pack by hand at this stage.

I'm a solo developer in India building this in public. The scoring is early and sometimes wrong. [FILL: one concrete limitation.] Feedback on where it's wrong is the most useful thing you can give me.

**First comment (from you)**
I'm the maker. Short version of why I built this: [CONFIRM story from 02-x-posts, day 1]. Happy to answer anything about how the scoring works or what's manual behind the pack. I'm here all day.

---

## 2. Show HN: Wed 2026-12-16

Rules (research 03): Show HN is for something people can try; landing pages and fundraisers don't qualify; no sign-up wall preferred. https://news.ycombinator.com/showhn.html and https://news.ycombinator.com/newsguidelines.html . HN readers dislike AI-written content, so lead with the technical angle. Do not ask for votes; voting rings are detected [secondary]. Post only if the card works with no signup and no payment. Otherwise skip. Reread the current guidelines on the day, including anything about generated text in comments [VERIFY].

**Title**
Show HN: A scorecard for how generic your writing sounds (paste text, no signup)

**Text**
I'm a solo developer. I built a small tool that scores a few pasted posts on how much they read like generic AI output versus a specific person. It prints a shareable image. It only analyses what you paste, nothing is fetched from accounts.

How it scores: [FILL: the real approach, e.g. features you measure. Do not describe anything the code does not do.]

What I know is wrong: [FILL: honest limitations, e.g. short samples, non-English text, code blocks].

There is a paid human-reviewed service behind it for developer founders, but you don't need it to use the tool. Link to the paid offer is in my profile, not here.

I'd appreciate criticism of the scoring. Where does it give a high score to something obviously generated, or a low score to something obviously written by a person?

Be present in the comments for several hours. Reply to critics first. Do not argue.

---

## 3. r/SideProject: Thu 2026-12-17, only if the account has history

Rules (research 03): most launch-friendly of the subreddits listed, but each subreddit's mods set the rules and "9:1" is a community heuristic, not a Reddit rule. https://redship.io/blog/reddit-self-promotion-rules-2026 . Read the sidebar and pinned posts [VERIFY]. New accounts with promo posts get removed; comment helpfully for a week first. Disclose that you are the maker. One post, one subreddit.

If you have no history by then, skip. Do not create a new account for this.

**Title**
I'm a solo dev in India. I built a free scorecard that checks how generic your writing sounds, and a few things went wrong

**Body**
I make developer tools and wanted to post about my work, but posts written with a chat model read as generic to me. I built a free scorecard that checks pasted text for that, then a paid service on top of it for developer founders.

What I learned in two weeks: [FILL: real lessons only, e.g. what people said about the samples].

What went wrong: [FILL: real mistake].

I'm the maker. The free tool needs no signup: [LINK]. I'd like feedback on whether the score matches your own sense of your writing.

Not asking for upvotes. Happy to answer questions on the payments setup in India (Dodo and Razorpay) if that's useful. [Only include if true and you really are willing to answer.]

---

## 4. Indie Hackers build log: Fri 2026-12-11

Rules: research suggests posting real numbers once payments are live; IH is for credibility more than traffic. Post bodies were not fetchable by research, so check the current guidelines [VERIFY].

**Title**
Week one: I'm selling a manual-first content pack to developer founders. Here are the real numbers.

**Body**
Context: solo developer, India, no audience to speak of [CONFIRM].

What I'm selling: 10 LinkedIn/X posts from a founder's repo and 5 past posts, delivered in 24 hours, $99 (Rs 4,999 in India [CONFIRM]). I review each pack myself. A free Voice Report Card is the top of the funnel.

Numbers so far:
- Qualified DMs sent: [FILL]
- Replies: [FILL]
- Free samples written: [FILL]
- Report cards run: [FILL]
- Paid: [FILL]

What I did to take payments from India without Stripe: [FILL: real steps, what Dodo/Razorpay asked, how long KYC took]. (Research 03 suggests this is a strong hook for IH readers; only post it if you have real details.)

What I'm unsure about: whether technical founders will pay for this at all. The one public HN thread I found on a similar idea got replies about trust, not payment [research 01]. I'll report back on 12-18.

Ask: if you've sold a service like this, what price did you start at?

---

## 5. dev.to article draft: write 12-12, publish 12-13

Research 03: one honest article with code, slow burn, few paying users in 14 days. Its value is evergreen search and credibility. Do not stuff links. Disclose that you build the product. [VERIFY dev.to current self-promotion guidelines.]

**Title**
How I try to measure whether writing sounds like a specific person

**Tags**
ai, writing, python, buildinpublic (use whichever you really used)

**Outline and draft text**

Intro
I build developer tools and wanted to post about them without spending an hour fixing generic-sounding drafts. That sent me down the question of what "sounds like you" means in measurable terms. This is what I tried, what failed, and where it stands. I build BrandOS, so I'm not neutral.

Section 1: What people call "AI-sounding"
Fortune's piece on LinkedIn's slop button lists three tells: em-dashes, rhetorical-question openers, and lists of three (https://fortune.com/2026/10/06/ai-slop-marketing-ghostwriter-copy/). I started with those as features. [FILL: what you actually measured, e.g. punctuation rates, sentence-length variance, opener patterns].

Section 2: Representing a person's voice
[FILL: the real method. e.g. features from 5 pasted posts; what you store; what you throw away.] Show a small real code snippet, 15-30 lines, from your repo. Do not publish code that is not what runs.

Section 3: What didn't work
[FILL: at least two real failures. If you only have one, write one.] Examples to check against reality: too-short samples, posts with many code blocks, posts that were already edited by a tool.

Section 4: Why commits aren't enough
Commits describe what changed, not why. A dev.to post by Caleb Rhodes puts it as "Commits are engineering evidence, not a public narrative." (https://dev.to/calebrhodes/how-to-turn-git-commits-into-build-in-public-posts-with-codex-26md). That is why the service asks three questions. [Quote only that short line; keep attribution.]

Section 5: What I'd do next
[FILL: honest next steps and open problems.]

Close
Free scorecard (paste your own text, nothing is fetched): [LINK]. Tell me where it's wrong.

---

## What not to do anywhere

- No upvote requests or coordinated commenting.
- No identical text across communities.
- No claims of users, revenue, or testimonials you do not have.
- Do not promote in a community's off-limits channels (research 03: r/SaaS restricts promotion to specific threads; many Discord/Slack servers ban unsolicited promo [VERIFY each]).
