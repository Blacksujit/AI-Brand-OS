# 019 Waitlist demo, paid skip-the-line, Monday brief placement (spec + plan + tasks, one page)

Status: APPROVED by founder 2026-12-13. Pre-check run (section 8); build starts at step 1.
Inputs: founder question 2026-12-13 (where Monday brief goes; waitlist should be more than an email box), `docs/gtm/09_FIRST_PAYMENT_PLAN.md`, spec 017 (waitlist), spec 018 (offer).

## 1. Problem
- The waitlist page is an email box. It shows nothing of the product and asks for trust with no proof.
- "Monday brief" (a Pro, repeat-use feature) sits in the top nav of every page, including `/try`. A first-time visitor sees a feature they cannot judge yet, beside the one action we want.
- A person who would pay to skip the line has no way to do it from the waitlist.

## 2. Decisions (founder to confirm)
D1. Monday brief leaves the header nav. It appears on the result screen after a first rewrite, beside "Keep these answers for next week?", Pro-locked as today. `/brief` itself stays.
D2. No new price tier. The paid skip-the-line is the existing Pro pass (Rs 149 / 30 days) and the founding seat (Rs 999 / 12 months, 10 seats). A "Rs 200 VIP seat" is rejected: it would cost more than 30 days of Pro.
D3. No referral or queue-position game. Evidence for it is vendor blogs about consumer products with millions of sign-ups; our cohort is about 20 people invited one by one.
D4. The product is the hook: a visitor pastes a draft on the waitlist page and sees the generic phrases marked at once, with no model call. The email is asked for the next step (questions and rewrite).

## 3. Requirements
R1. `WaitlistPage` shows a paste box above the email form. Marking uses the existing rule-based `slopReport` + `markablePhrases` (same as `LivePenInput`), client-side. Nothing is sent to the server while typing.
R2. After the paste, one line says how many phrases were marked and that the rewrite needs the invite. The email form sits under it. If nothing is marked, say so plainly ("Nothing generic found by the quick check"), do not invent a mark.
R3. Junk input (link, too short, code) gets the existing gate message, same as `/try` (`classifyPost`).
R4. The pasted text is not stored and is not sent with the email. The waitlist row keeps only email and the optional note, as in 017. The page says so in one line.
R5. A "Skip the line" block under the form: Pro pass Rs 149 and Founding seat Rs 999, each linking to its existing `/pay/*` page. Copy states what is true: UPI, no auto-renew, code sent after the payment is checked by hand, founding seats include a 15-minute observed session. No "seats left" number unless it is read from one maintained value (`FOUNDING_SEATS_LEFT` in `features/offer/content.ts`, updated by hand); if unset, show only "10 seats".
R6. Header: remove the "Monday brief" link (`features/offer/components/OfferHeader.tsx`). Add a "Monday brief (Pro)" link in the post-rewrite result block, after the vault prompt.
R7. Nothing here promises reach, results, scale, or "first". No countdowns.

## 4. Honest limits
- Rule-based marks are weaker than the model read; the page labels them "quick check".
- Waitlist conversion evidence is thin (vendor blogs, anecdotes); this is a test. Pass bar: at least 2 of the next 10 waitlist visitors who paste a draft also leave an email, and at least 1 pays within 14 days. If not, remove the paste box idea or change the audience, not the price.
- The founding cap and the seats-left value are manual.
- A paid skip-the-line only works while access codes are still issued by hand.

## 5. Design
- `features/waitlist/components/WaitlistDemo.tsx`: textarea plus marked mirror, reusing `LivePenInput` (do not duplicate its alignment code); props only, no fetch.
- `features/waitlist/components/SkipTheLine.tsx` + copy in `features/waitlist/copy.ts`; prices read from `payableItems` (no second source of truth).
- `OfferHeader` nav change; `PostStep`/`RewriteResult` gets the Monday brief link.

## 6. Tests
Pure: marked count for a known buzzword post and for a clean post (0 marked, plain message); junk input shows the gate message. Waitlist submit body does not contain the pasted text. `SkipTheLine` prices equal `payableItems`. Nav no longer lists `/brief`; result block lists it. Existing 017 tests still pass.

## 7. Plan and tasks
1. Copy and `WaitlistDemo` with tests (R1-R4).
2. `SkipTheLine` and price wiring (R5).
3. Nav move (R6).
4. Gates: test, tsc, lint, build; browser check at 390 and 1440 (no overflow, no console errors); live smoke after merge.

## 8. Not checked yet
Whether the rule-based marks are good enough to be a convincing demo on real consultant drafts: run `slopReport` on 10 real posts before step 1 and drop the demo if fewer than 6 get at least one sensible mark.

### Pre-check result (2026-12-13, run locally, nothing sent anywhere)
Ran `slopReport` + `markablePhrases` on the 30 posts in `frontend/eval/private/posts.json` (founder's own and public posts, not consultant drafts; labels are Claude's).
- Of the 10 labelled generic: 8 got a word or phrase mark. 6 are clearly right ("cutting-edge", "thrilled to announce", "excited to share", "the future of", "landscape", "seamless"); 2 only got "journey" (weak). 2 got nothing sensible (hashtags only).
- Gate (6 of 10 with a sensible mark): PASSES on generic posts, but only just if "journey" is not counted.
- Problem found: nearly every post, including specific ones, gets hashtag marks (e.g. `#AIBrandOS`, `#Hackathon`). In a demo that would mark a good post as generic. Decision: the demo does not mark or count hashtags. Add a test for it.
- Not covered: real consultant drafts. Rerun on 5 to 10 of them from the pilot before inviting people to rely on the demo.

### Founder direction 2026-12-13 (after pre-check)
- Hashtags are not marked or counted in the demo (noise). Revisit as the scorer improves.
- Plainspoke must never call a human-written post "AI". The demo and every new line say "generic phrases", never "AI-written". Existing copy that frames it as AI detection is listed in the reply to the founder and needs its own decision (not part of 019 build).
- Real fix for false flags is the memory/personality layer (vault facts + voice learned from the user's own posts). It is a separate spec, not 019.
