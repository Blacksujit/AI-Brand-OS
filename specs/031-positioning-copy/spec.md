# 031 Positioning copy for the paid test (V1.1)

Status: APPROVED 2026-12-18 by the founder, except C3: pricing stays exactly as it is (Rs 149 / 999 / 2,999). C3 is withdrawn.
Source: docs/research/10_PROBLEM_VALIDATION.md, "What should change" and "Claims the marketing must never make" (approved 2026-12-18).

## 1. Why now
The two-week paid test (docs/gtm/14_VALIDATION_SPRINT.md) sends 40 warm contacts and 10 ghostwriters to the site. Today the screens they land on break two rules the research set:
- They call the reader's own draft slop ("Your post, with the slop taken out", "How sloppy is yours?"). Research: writers resent this, and it puts us on the accuser's side.

The test's pass signal is people paying, so the copy they read is part of the test. This is copy only: no new feature, no change to scoring, questions, rewrite or tracing.

## 2. Current copy (33 lines in frontend/, checked 2026-12-18)
| Where | Now |
|---|---|
| Score label: `features/redpen/copy.ts` liveScore, scoreLabel; `PenScore.tsx` aria-label | "Slop score" |
| Result title: `features/redpen/copy.ts` resultTitle | "Your post, with the slop taken out" |
| Share text: `lib/roast/share.ts`, `ShareBar.tsx` | "My post scored N/100 on the Slop Score ... How sloppy is yours?" |
| Share card and page: `app/api/og/route.tsx`, `app/r/page.tsx` | "SLOP SCORE", "How sloppy is yours?", "Someone shared their Slop Score" |
| Offer: `features/offer/content.ts` | "Unlimited Slop Score roasts", "Before and after Slop Score", FAQ answer |
| Terms: `app/legal/terms/page.tsx` | "Slop Score checks" |
| Site title/description: `app/layout.tsx` | "posts that sound like you"; "We mark the generic phrases in red..." |
| Top score band: `lib/roast/band.ts` (shown on the roast result) | "Certified slop" (added 2026-12-18, PROPOSED) |
| Roast model prompt: `lib/prompts/roast.ts` ROAST_SYSTEM_PROMPT | "You are the Slop Score judge", so model headlines can say "slop" (added 2026-12-18, PROPOSED) |

Internal names (`slopReport`, `GenericnessReport`, route names) are not shown to users and stay.

## 3. Changes
**C1. The score becomes a specifics check.** Every shown "Slop Score / Slop score" becomes "Specifics check". The number stays as it is (same detector, same bands); its label says what it measures: "generic score N/100, lower is better". No line on any screen calls the user's post slop or sloppy.
- Result title: "Your post, with your details in".
- Share text: "My draft's generic score: N/100. "<headline>" Check yours:" (no "sloppy").
- Share card and /r page: "SPECIFICS CHECK" and "Check yours"; /r title "Specifics check N/100".
- PROPOSED 2026-12-18 (found while planning): top band title "Certified slop" becomes "Mostly template". Band keys, ranges, colours and emoji stay.
- PROPOSED 2026-12-18: the roast prompt calls the model "the specifics judge" and gains one rule next to the no-AI rule: never use the words slop or sloppy. Roast output is otherwise unchanged; the rule only removes the word from model text.

**C2. Headline promise.** Site title: "Plainspoke: posts only you could have written". Description leads with this week's real work and "every line shows where it came from", keeps "Free to try". Pricing h1 stays "Post like you, every week." (already the weekly routine).

**C3. Withdrawn.** The founder keeps the current prices (2026-12-18). No price, plan or pay page changes.

**C4. A guard test, so the copy cannot drift back.** One test reads every user-facing copy module listed in section 2 (plus `lib/prompts/roast.ts` fallback lines, and if approved the band titles and the roast system prompt) and fails on whole-word "slop" or "sloppy". It fails on today's code.

## 4. Acceptance
- C4 test fails before, passes after; npm test, lint, typecheck, build pass.
- On staging at 390 and 1440 px: landing, roast result, share card (/api/og), /r, /pricing, /waitlist skip-the-line. No "slop" visible anywhere; Prices unchanged.
- No claim from the research's "never say" table appears anywhere.

## 5. Founder answers (2026-12-18)
1. C1, C2, C4 approved.
2. Pricing: no change. C3 withdrawn.

Not in scope (needs its own spec after the test reads out): the weekly "what happened this week?" prompt, the ghostwriter approval view, a concierge tier on the site.
