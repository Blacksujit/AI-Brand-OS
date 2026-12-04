# 04 - DM scripts (Post Studio, revised 2026-12-05)

Replaces the earlier $99 "Release Content Pack" scripts. The offer is now the free Post Studio (no signup, 3 free runs a day) plus one-time packs:

| Pack | INR | USD | What they get |
|---|---|---|---|
| Starter | Rs 299 | $5 | 20 generations (3 posts each, so 60 posts) |
| Pro | Rs 799 | $12 | 100 generations (300 posts) |
| Done for you | Rs 2,999 | $49 | 10 posts from their release, edited by you, within 24h, one round of changes |

Source of truth for prices and terms: `frontend/features/offer/content.ts` and `/legal/refund`. If those change, change this file.

## Rules

- **Don't send until generation works.** Every script below assumes you ran the Studio on their material. That needs `GEMINI_API_KEY` on production. Until it's set, only the "ask first" message can go out.
- One person, one message. Name something specific they shipped: [THING] = a release, a changelog entry, a launch post. If you can't name one in 3 minutes of reading, skip them.
- Read the posts before you send them. If a post states a fact you can't see in their public material, delete that line. Never send a post that invents a number, a user count or a quote.
- Say plainly that you built the tool. No fake urgency, no "limited spots".
- Two follow-ups at most, then stop. "No" ends it.
- Volume: 15 new DMs a day on X and 15 on LinkedIn (30 total, spec §8). Log every send in the tracker (see 05).

Placeholders: [NAME], [THING], [REPO_OR_LINK], [SITE] = https://brandos-three-gray.vercel.app, [SCORE_BEFORE]/[SCORE_AFTER] = Generic-o-meter numbers from your run.

---

## 1. First message: send the posts (default)

Use this when they have 2+ public posts to copy the voice from **and** a public release note. Run the Studio on those first. Paste the post that fits the platform you're DMing on, not all three.

**X DM**

> Hi [NAME], saw [THING]. I'm building a small tool that turns release notes into posts in the author's own voice, and I tried it on yours. Here's what it wrote:
>
> [POST]
>
> It's free to use at [SITE] if you want the LinkedIn version or a different angle. Does this sound like you, or not quite?

**LinkedIn message (after they accept the connection)**

> Thanks for connecting, [NAME]. I ran [THING] through a tool I'm building that writes posts in the author's own voice, using a few of your earlier posts as the sample. This is what came out:
>
> [POST]
>
> If it misses your voice, tell me where. That's the most useful thing for me right now. It's free at [SITE] if you want to try your own version.

Why this order: the post is the pitch. Ending on "does this sound like you?" gets more replies than a link, and a "no, because…" is still useful feedback.

## 2. First message: ask first (no past posts to learn from, or the post came out weak)

> Hi [NAME], saw [THING]. I'm a solo dev building a tool that turns release notes into posts that sound like the person who shipped them. Want me to run yours through it and send you the result? Free, private, nothing gets posted.

If they say yes, send section 1's message without the first sentence.

## 3. LinkedIn connection note (300-character limit [VERIFY in the app before first use])

> Hi [NAME], liked [THING]. I'm building a tool that turns release notes into posts in the author's own voice. Happy to send you one made from yours, free.

---

## 4. Follow-ups

**After the posts, no reply (3 days)**

> Did that read like you? A one-word answer is fine. "No" helps too.

**Last one (4 days later)**

> Last note from me. The Studio stays free at [SITE] if you want it for your next release. Good luck with [THING].

## 5. When they reply positively

They liked it or used it. Mention the packs once, plainly:

> Glad it worked. If you post often, there are packs so you don't hit the 3-a-day free limit: Rs 299 / $5 for 20 runs (60 posts), or Rs 799 / $12 for 100. One-time payment, no subscription. If you'd rather not write anything yourself, I can do 10 posts from your next release, hand-edited, within 24 hours, for Rs 2,999 / $49. [LINK]

Until checkout links exist, replace [LINK] with: "Reply here and I'll send a payment link." After payment, email the access code (see HANDOVER: `STUDIO_ACCESS_CODES`).

## 6. When they reply negatively ("doesn't sound like me")

> Thanks, that helps. What's off: the tone, the length, or something it got wrong about the release?

Write their answer down in the tracker. That is the prompt-tuning data. Don't pitch.

---

## 7. Objection replies

**"Can't I just use ChatGPT?"**

> You can. The difference is the setup: this one learns from your own posts every time and flags the phrases that make posts sound AI-written (that's the Generic-o-meter score). Yours went from [SCORE_BEFORE] to [SCORE_AFTER]. If ChatGPT already gives you posts you'd publish, keep using it.

Only quote the score if you have both numbers from your own run.

**"Is my stuff stored? Will you post as me?"**

> Text you paste into the Studio goes to Google's Gemini API to write the posts. We don't store it. I never post anything for you: you get text, and you decide what to do with it. Full details are at [SITE]/legal/privacy.

This matches `/legal/privacy`. Don't promise more than that page says, and don't claim certifications.

**"Is this automated?"**

> The Studio is AI-generated. You get the drafts straight away. The Done-for-you pack is the one where I edit every post by hand.

**"What if I pay and it's bad?"**

> Ask within 7 days and you get a full refund, as long as you've used less than half the pack's runs. For Done-for-you I rewrite once, and if it's still not right you get a full refund.

This matches `/legal/refund`. If that page changes, update this answer.

**"Not now"**

> No problem. It stays free at [SITE] whenever you need it.

---

## 8. Pass bar (from spec §8)

5 paid packs by 12-10. If there are fewer than 2, the problem is reach, not price: move to the job-seeker angle ("projects → LinkedIn posts"), with the same scripts and [THING] = a project they built.

Reply and conversion rates are unknown until you have your own numbers. Don't plan around any rate.
