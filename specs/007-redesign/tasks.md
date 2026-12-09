# Tasks: Plainspoke redesign, slice 1 (draft path)

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Status**: approved by the founder 2026-12-09

In each code task the tests come first and must fail for the expected reason before the code is written. Text comes
from the canvas into `features/redpen/copy.ts`. "Founder" marks a step only the founder can do.

## 1. Setup

- [x] T001 Branch `007-redesign` from `origin/main`
- [x] T002 Green baseline: `npm test` 318/318, lint clean, `tsc` 0 errors, `next build` OK (2026-12-09)

## 2. Logic (no browser)

- [x] T003 `lib/flow`: `step`, `questionIndex`, actions `goTo`, `next`, `skip`; roast, questions and rewrite successes move
      the step. Tests: every existing reducer test still passes unchanged; each step reached in order; Back (`goTo`) after
      each step keeps the draft and every answer; a new roast still clears the fix; reset keeps the code
- [x] T004 `lib/flow/steps.ts`: `reachableStep` (no post without a rewrite, no question past the last, no marked without a
      roast) and `canWriteNow` (one answer with text). Tests for each stale Back entry and for all-skipped
- [x] T005 [P] `lib/flow/persist.ts` with storage passed in. Tests: round trip; bad JSON, old version and over 200 KB all
      give Home; the Pro code, `busy` and `error` are never written
- [x] T006 [P] `lib/sources/takeOut.ts`. Tests: the number in one sentence, in two sentences, not found (text unchanged),
      sentence at the start and the end, line breaks kept
- [x] T007 Route test: a rewrite that fails after the reservation leaves the free count where it was (ADR-007). If it
      fails, stop: the "didn't use a free post" line can't ship until it passes
- [x] T008 Add the new test files to the `test` script; `npm test` green

## 3. Hooks

- [ ] T009 `useFlowActions`: roast, questions and rewrite moved out of `RedPenFlow` without behaviour change (saved code,
      vault facts, voice exemplars, paywall on 402 and a rejected code)
- [ ] T010 `useStepHistory`: `pushState` per step, `popstate` to `goTo`, focus on the step's `h1`, scroll to top
- [ ] T011 [P] `useSlowAfter(8000)` for both waits; `useFlowPersistence` wiring ADR-003 on load and on change

## 4. Screens (each checked at 390 and 1440 against its canvas screen before the next)

- [ ] T012 `HomeStep`: headline, subline, "I have a draft" (filled), privacy line and link, the made-up example (beside the
      headline on desktop)
- [ ] T013 `DraftStep`: "Paste your draft", the live red pen input, "Paste" (filled), "No draft? Tell us what happened"
      hidden until slice 2
- [ ] T014 `MarkedStep`: score and band, the marked draft, "What it actually says", "Fix it" (filled), "Share score"
      (today's `ShareBar`); the not-English message case
- [ ] T015 `WaitStep`: questions loading and writing your post, the user's own words shown, slow line after 8 s
- [ ] T016 `QuestionStep`: quoted phrase, "N of M", one input, Next / Write my post, Skip, Write it now (ADR-004); the
      fallback-questions note kept
- [ ] T017 `PostStep`: editable post with tappable sentence sources, untraced number with "Take it out", "Post on
      LinkedIn" (filled), Copy, score change, "Share before and after", "Versions for X and Threads (Pro)" with the
      locked-tap panel, the saved-code notice, "Saved facts and voice" link opening today's vault and voice parts
- [ ] T018 `LimitStep` (402, today's `Paywall`) and `FailedStep` ("Try again", "Change my answers")
- [ ] T019 `StepFlow` renders the current step; `OfferPage` uses it; delete `RedPenFlow.tsx` and `FixQuestions.tsx`;
      nothing imports them

## 5. Checks

- [ ] T020 Gates: `npm test`, lint, `tsc`, `next build`
- [ ] T021 Browser, local, 390 and 1440: full draft path; Back at every step; reload on question 2 keeps the answers;
      402 with the free count at 0; a Pro code; a locked tap; vault and voice behind their link; Tab order and focus;
      no sideways scroll at 360, 768, 1024
- [ ] T022 Push, draft PR via `scripts/pr.sh` with canvas-beside-build screenshots for each screen; repeat T021 on the
      deploy preview
- [ ] T023 **Founder**: on both phones, the preview's draft path and the back swipe (iOS Safari if one is an iPhone);
      approve the merge (it goes live on merge)

## Stop points

After T008 the logic is safe to leave on the branch. After T019 the page works end to end; T020 to T023 decide if it
ships. The 12-10 beta is not touched by any of this until the merge.
