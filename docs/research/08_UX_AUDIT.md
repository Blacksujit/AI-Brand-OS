# UX audit, 2026-12-10 (spec 016, step 1)

How measured: Playwright against `npm run dev` (localhost:3000), real model (Gemini then Groq backup), viewport 390x844, then 1440x900 for Home and Draft only. State sampled every 400-500 ms. Screenshots in `docs/research/ux-audit/`.
Caveats: dev server (first load 7-9 s is compile, ignore it; re-measure on a production build). Model times are one run each, so treat as a range. Not checked: Pro code, locked tap, Take it out, vault and voice sheets, 1440 for Marked/Questions/Post, real-phone touch, screen reader.

## Timings, happy path (one real run)
| Action | Wait | What the user sees while waiting |
|---|---|---|
| Roast it (Draft step) | 8.3 s and 15.7 s in two runs | Stays on Draft. Only the button text changes to "Reading it…". No status region, no steps, no progress. |
| Fix it (Marked step) | 11.7 s | Wait screen "Looking for what's missing" + "Reading it through. A few short questions are next."; adds "Taking longer than usual." at 8 s. |
| Write my post (last question) | 5.9 s | Wait screen "Writing your post" + "Using only what you told us." |
| Step to step with no model call | instant | Not measured for animation (see F4). |

## Findings
| # | Severity | Finding | Fix |
|---|---|---|---|
| F1 | blocks | Roast wait is the longest silent wait (8-16 s) and is the first thing a new user does. It is the only wait that has no screen: Draft stays put with a disabled button. This is the "no clear processing prompt" the founder reported. | Give Roast the same Wait screen as the other two, with a named pipeline ("Reading it", "Marking what sounds like AI", "Checking each phrase") that advances on a timer and never claims a stage the server did not do. Show the post being struck as the result lands. |
| F2 | blocks | 8-16 s to first value. The product's hook (red pen on your draft) arrives after the user has already waited with nothing. Rules-based strikes exist client-side already (the Draft step shows "Slop score 24/100 . 3 marked" live) but are not used as the first reveal. | Show the instant rule-based strikes immediately on submit, then upgrade to the judge result when it lands (judge spans merged). Needs a spec decision, since the score can change after the judge. |
| F3 | annoys | Three different wait treatments: button text, a full Wait screen, and "Taking longer than usual" only on the second and third. No shared pattern. | One WaitStep for all three requests; slow note on all. |
| F4 | annoys | Step changes are hard cuts: the heading is swapped and focus lands on BODY after clicking (focus did not move to the new heading in the error case; not tested for success transitions). During the Roast wait `scrollY` jumped between 0 and ~57 several times in dev (likely the sticky/auto-scroll logic or layout shift). | Verify on a production build; one shared transition, move focus to the heading, scroll to 0 once. |
| F5 | annoys | Browser Back from Post lands on question 1, not the last question answered. Reload on Post restores correctly. | Make history keep questionIndex when going back from Post. |
| F6 | annoys | Last question has only "Write my post"; earlier ones have "Next" and "Skip". A user who has nothing to add to the last question has no Skip. | Add Skip (or "Write it anyway") on the last question. |
| F7 | annoys | Home first screen has one button, "I have a draft", then a second screen with the paste box. Founder's direction: paste box on Home. The made-up example right column is static. | Slice from HANDOVER direction 1 (Home is the product). |
| F8 | annoys | Marked screen has two share rows (Post on X, Share on LinkedIn, Copy link, Share) and Fix it competes visually; the score circle sits below the draft so the verdict ("100 / certified slop") is below the fold on 390. | Score first, then strikes; one share row. |
| F9 | polish | Junk paste is refused inline ("Paste a whole post, at least a couple of sentences."), good, but only after the button is pressed? It showed in the counter row before submit; the button stayed enabled. | Disable or explain on the button. |
| F10 | polish | Error text shows once, in a role=alert, but a second empty role=alert exists (empty announcements are noise for screen readers). | Remove the empty alert. |
| F11 | polish | Non-English paste (Hindi): handled with a clear message, still offers Fix it. Took 16 s to reach it, same silent wait as F1. | Covered by F1. |
| F12 | ok | Rate limit (429), server error (500) and offline all show a plain message in an alert and keep the draft. No sideways scroll at 390 or 1440 on the screens checked. Reload restores Post. | none |

## Not reproduced
402 Limit and the Failed step: my first mock used the wrong body shape, then I only retested 429/500/offline, which the client treats as an inline error on Draft. The 402 path is exercised only by the Rewrite call; it still needs a check by forcing a quota on /api/rewrite.

## Proposed fix list for founder approval (in order)
1. F1+F3: one WaitStep with a named pipeline for Roast, Questions and Rewrite.
2. F2: instant rule strikes, judge result merged when it lands (decision needed: allowed to change the score after it appears?).
3. F4+F5+F6: one transition, focus to heading, Back keeps the question, Skip on the last question.
4. F7+F8: paste box on Home; Marked screen reordered so the verdict is above the fold; one share row.
5. F9+F10: small polish.
Share card / OG image (viral layer) stays slice 4; not part of this audit.
