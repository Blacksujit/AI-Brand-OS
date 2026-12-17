# 031 Positioning copy for the paid test (V1.1)

Status: DRAFT, needs founder approval (section 5) before any code.
Source: docs/research/10_PROBLEM_VALIDATION.md, "What should change" and "Claims the marketing must never make" (approved 2026-12-18).

## 1. Why now
The two-week paid test (docs/gtm/14_VALIDATION_SPRINT.md) sends 40 warm contacts and 10 ghostwriters to the site. Today the screens they land on break two rules the research set:
- They call the reader's own draft slop ("Your post, with the slop taken out", "How sloppy is yours?"). Research: writers resent this, and it puts us on the accuser's side.
- Pricing leads with Rs 149 for 30 days, which reads as a toy to the buyer we now target (B2B tech consultants, fractional CTOs, agency founders, ghostwriters).

The test's pass signal is people paying, so the copy they read is part of the test. This is copy and pricing data only: no new feature, no change to scoring, questions, rewrite or tracing.

## 2. Current copy (33 lines in frontend/, checked 2026-12-18)
| Where | Now |
|---|---|
| Score label: `features/redpen/copy.ts` liveScore, scoreLabel; `PenScore.tsx` aria-label | "Slop score" |
| Result title: `features/redpen/copy.ts` resultTitle | "Your post, with the slop taken out" |
| Share text: `lib/roast/share.ts`, `ShareBar.tsx` | "My post scored N/100 on the Slop Score ... How sloppy is yours?" |
| Share card and page: `app/api/og/route.tsx`, `app/r/page.tsx` | "SLOP SCORE", "How sloppy is yours?", "Someone shared their Slop Score" |
| Offer: `features/offer/content.ts` | "Unlimited Slop Score roasts", "Before and after Slop Score", FAQ answer; pro-month Rs 149 |
| Upgrade line: `features/redpen/copy.ts` | "Pro ₹149 for 30 days" |
| Skip the line: `features/waitlist/skipTheLine.ts` | offers pro-month (Rs 149) and founding-pro (Rs 999) |
| Terms: `app/legal/terms/page.tsx` | "Slop Score checks" |
| Site title/description: `app/layout.tsx` | "posts that sound like you"; "We mark the generic phrases in red..." |

Internal names (`slopReport`, `GenericnessReport`, route names) are not shown to users and stay.

## 3. Changes
**C1. The score becomes a specifics check.** Every shown "Slop Score / Slop score" becomes "Specifics check". The number stays as it is (same detector, same bands); its label says what it measures: "generic score N/100, lower is better". No line on any screen calls the user's post slop or sloppy.
- Result title: "Your post, with your details in".
- Share text: "My draft's generic score: N/100. "<headline>" Check yours:" (no "sloppy").
- Share card and /r page: "SPECIFICS CHECK" and "Check yours"; /r title "Specifics check N/100".

**C2. Headline promise.** Site title: "Plainspoke: posts only you could have written". Description leads with this week's real work and "every line shows where it came from", keeps "Free to try". Pricing h1 stays "Post like you, every week." (already the weekly routine).

**C3. Pricing leads with the year, not the month.**
- Rs 149 / 30 days (`pro-month`) is removed from the upgrade line and from skip-the-line. Its /pay page keeps working for anyone holding an old link (no broken links), but nothing on the site links to it.
- New payable item `pro-year`: "Plainspoke Pro, 12 months", Rs 1,999 one-time by UPI, same "doesn't renew by itself" wording. It appears beside the Rs 999 founding seat (ten seats). This is the Rs 999 vs Rs 1,999 test the founder approved; the sprint log records which one each payer picked.
- Done for you (Rs 2,999) is unchanged.

**C4. A guard test, so the copy cannot drift back.** One test reads every user-facing copy module listed in section 2 (plus `lib/prompts/roast.ts` fallback lines) and fails on whole-word "slop", "sloppy" or "₹149"/"149" as a price. It fails on today's code.

## 4. Acceptance
- C4 test fails before, passes after; npm test, lint, typecheck, build pass.
- On staging at 390 and 1440 px: landing, roast result, share card (/api/og), /r, /pricing, /waitlist skip-the-line, /pay/pro-year, /pay/pro-month (still 200). No "slop" visible anywhere; Rs 1,999 and Rs 999 shown, Rs 149 not shown.
- No claim from the research's "never say" table appears anywhere.

## 5. Founder questions
1. Approve C1-C4 as written? (One yes covers all.)
2. Rs 1,999 for 12 months as the second price: yes, or another figure?

Not in scope (needs its own spec after the test reads out): the weekly "what happened this week?" prompt, the ghostwriter approval view, a concierge tier on the site.
