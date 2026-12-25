# 11 · Virality audit (2026-12-21)

Question from the founder: how do open-source and paid tools go viral, and where can Plainspoke build that in?

## 1. What spreads, and why

| Product | What travels | Why people pass it on |
|---|---|---|
| Loom, Calendly | The thing you send (a video, a booking link) | Using it *is* sharing it. Every viewer meets the product. |
| Spotify Wrapped | A card about you | It flatters you, so posting it costs nothing socially. |
| Viral Post Generator (Tom Orbach, Aug 2022) | A parody LinkedIn post | People shared the *joke about LinkedIn cringe*, not their own work. Slow start, then press. Bought by Taplio. |
| Cal.com, Plausible, Excalidraw | The repo, then a hosted paid tier | Open source earns trust and stars (HN, a big tweet, a newsletter). Money comes from hosting or Pro. |

Two rules follow:
1. **People share what makes them look good or funny.** They do not share what makes them look bad.
2. **The best loop is one where normal use puts the product in front of someone new**, with no "please share" step.

The Viral Post Generator matters most for us: it went viral on *the exact joke Plainspoke is built on* (LinkedIn cringe). It mocked the cringe. Plainspoke fixes it, which is more useful and should be just as shareable.

## 2. What Plainspoke has today (checked on staging)

- After a roast: `ShareBar` (X, LinkedIn, copy link, native share) → `/r?c=<token>` page → `/api/og` card.
- **Problem A: the card shares your own score.** "My post scored 32/100, generic" makes you look bad, so by rule 1 people won't post it. The share is asking the user to shame themselves.
- **Problem B: `/r` is off-brand.** Dark background, orange pill button, monospace eyebrow: it looks like a different product. The site and the OG card use paper + red pen. Screenshot: `ux-audit/` (390 px, 2026-12-21).
- **Problem C: wrong copy on `/r`.** With a bad or missing token it still says "Someone shared their specifics check" above "How generic is your post?".
- **Problem D: we share a number, not our signature visual.** What makes Plainspoke recognisable is the red pen on the landing draft: crossed-out clichés with handwritten "who isn't?" and "since when?". The share card has none of it.

## 3. Proposals, ranked by reach per effort

1. **Before → after card (pride share).** Once a rewrite is done, share a card showing one crossed-out cliché line in red pen, the plain line that replaced it, and "fixed by Plainspoke". The user looks like the person who writes plainly. One OG card plus one share button on the post step. *Small.*
2. **Red-pen markup card (joke share).** The shareable thing is the marked-up draft: clichés struck through with the handwritten notes, like the landing hero. No author name and no score. It's funny and recognisable without shaming anyone. *Medium: render the markup in the OG image.*
3. **Fix `/r` (Problems B and C).** Use the paper theme and red pen, show the card the visitor clicked, and give one button that opens the roast box. Without this, proposals 1 and 2 lose people at the landing step. *Small; do it with 1.*
4. **Open-source lint as the distribution channel.** A free CLI or browser check ("plainspoke lint") that flags clichés locally. It gets stars on GitHub and HN, and paid Pro stays the hosted writer. This is the Cal.com/Plausible pattern and fits the v2 plan (OSS lint + paid Pro). *Large; spec separately.*
5. **Not recommended: roasting other people's posts.** It's viral, but it targets real people and goes against the honest-by-design promise.

## 4. Suggested order

Ship 3 and 1 together as one PR into staging, measure shares → `/r` visits → roasts for a week with Cloudflare Web Analytics, then decide on 2 and 4.

## Sources
- https://openviewpartners.com/blog/saas-product-viral-loop/
- https://posthog.com/blog/growth-loops
- https://www.growthunhinged.com/p/your-guide-to-product-virality
- https://www.timesofisrael.com/israeli-tech-worker-goes-viral-with-ai-bot-that-churns-out-cringe-linkedin-posts/
- https://www.pcworld.com/article/3302381/cringebot-3000-is-a-hilarious-ai-tool-for-insufferable-linkedin-influencers.html
- https://plane.so/blog/how-we-got-to-20k-github-stars
- https://pristren.com/blog/open-source-as-marketing-strategy
