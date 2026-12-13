# Tasks 020 (direction A). Status: DRAFT, awaiting founder approval.
Each PR: from origin/main, npm test, tsc, lint, build, browser check at 390 and 1440 (scrollWidth equals clientWidth), reduced-motion check, screenshots in the PR. Do not stage parked paths (frontend/lib/payments, specs/010, 013, 014, scripts/poc, tsbuildinfo).

## T0 Baseline (before a merges)
- [ ] T0.1 Count waitlist rows (npm run waitlist:export, count only) and note date range.
- [ ] T0.2 Lighthouse mobile on /, /waitlist, /pricing from the live site: record accessibility and performance scores in docs/research/design-refresh/BASELINE.md.

## PR a: tokens, fonts, one mood
- [ ] T1 Load Anton and Caveat in app/layout.tsx via next/font/google (weights per plan section 5); expose --font-display, --font-hand.
- [ ] T2 globals.css: add --tape and font vars; contrast check script or manual numbers for the pairs in plan section 3, written into the PR.
- [ ] T3 /waitlist and WaitlistPage: switch to theme-paper, remove dark styling; keep every existing behaviour (form, demo, skip block).
- [ ] T4 Header and footer: Caveat logo, nav style from mockup; footer unchanged in content.
- [ ] T5 Update DESIGN.md (colors, typography, elevation, components, do's and don'ts) to match plan section 2.
- [ ] T6 Existing tests stay green; add none unless logic changes.

## PR b: hero, marks, sample
- [ ] T7 features/redpen: SampleCard component (taped card, marks from a fixed list, stamp), CSS in globals or a module; marks rendered as semantic text with aria labels (plan D5).
- [ ] T8 Pure module for the sample (text, marked phrases, notes) with a unit test: every marked phrase occurs in the text exactly once.
- [ ] T9 Home hero (HomeStep) and waitlist hero use SampleCard; buttons "Mark this sample" / "Paste mine"; reduced motion shows the final state; sample height reserved (CLS 0).
- [ ] T10 LivePenInput restyle (border, offset shadow), focus states visible, 44px targets.
- [ ] T11 Show mockups to 2 or 3 consultants BEFORE this PR is merged (founder-owned).

## PR c: marked result and share card
- [ ] T12 Marked result page restyle (verdict stamp, margin notes) without changing score logic.
- [ ] T13 Share card / OG image uses the new type and palette; render at 1200x630 and read the text.

## PR d: pricing
- [ ] T14 Pricing rows restyled; prices still come from payableItems; pay links unchanged.

## After each deploy
- [ ] T15 Live smoke on plainspoke.sujit.top: pages 200, no console errors, Lighthouse vs T0.2.
