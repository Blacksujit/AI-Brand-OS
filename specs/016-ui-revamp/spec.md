# Spec 016: UI revamp, implemented properly (draft, awaiting founder approval of the audit)

Source: founder feedback 2026-12-10. Supersedes "UI polish waits" (founder reversed it). Builds on DESIGN.md and the proposed direction in HANDOVER.md (2026-12-09): Home is the product, the reveal is the peak, the marked page is the share card.

## What the founder reported (verbatim themes)
1. The product feels vague: no Gen Z vibe, no virality feel.
2. Draft step: the button said "Paste". It should be the old roast feel ("Roast it"). DONE in fix/draft-button-roast.
3. Time and feedback on the draft step: a difference in how long it takes and no clear prompt that work is happening.
4. Screens freeze, then pop out; no proper navigation flow; user is not told when something is processing.
5. The UI revamp plan must be implemented fully, not partly.

## Step 1: audit (before any design change)
Walk every screen at 390 and 1440 with the real model, with a stopwatch, and record in docs/research/08_UX_AUDIT.md:
- Per screen: what the user sees in the first 100 ms, at 1 s, at 5 s, at 10 s of waiting (frozen? message? skeleton?).
- Every transition: does the page jump, remount or lose scroll/focus? Does Back work? Does reload restore?
- Every error and empty state: Limit (402), Failed, model down (rules-only), not-English, junk paste.
- Each finding gets a severity (blocks / annoys / polish) and a fix.

## Step 2: fixes that follow from the audit (the likely ones)
- Every wait shows a named pipeline ("Reading it", "Marking what sounds like AI", "Checking against what you said") with progress, never a frozen button. Honours reduced motion.
- One shared transition between steps (no pop-in); focus moves to the new heading; scroll resets.
- Roast voice everywhere: button "Roast it", headline first, red pen strikes appear on load.
- Gen Z / viral layer, built on the share card (spec slice 4): graded page as image/OG, "Say it plain." tagline, a score people want to post. No fake data, no em-dashes on the page.

## Out of scope
Voice (parked, docs/mvp/07_PARKED_TALK_IT_OUT.md), payments, vault changes, new model logic.

## Gate
Founder reads the audit and approves the fix list; then PLAN + TASKS; then build. Each screen browser-checked at 390 and 1440 before it ships. Pilot (docs/gtm/PILOT_5_CONSULTANTS.md) keeps running: the revamp is judged by what pilot users do, not by taste alone.
