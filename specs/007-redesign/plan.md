# Implementation Plan: Plainspoke redesign, slice 1 (draft path)

**Spec**: [spec.md](./spec.md) | **Status**: approved by the founder 2026-12-09
**Branch**: `007-redesign` from `origin/main` (ee44eac)
**Slice 1 screens** (canvas, read 2026-12-09): Home, Draft empty, Marked draft, Question 1 to 3, Your post (from a draft);
states: questions loading, writing your post, post failed, free posts used up, a number we can't trace, sentence tapped.
Phone 390 and desktop 1440 of each.

## What is there today

- `lib/flow/reducer.ts` is a pure state machine (roast, questions, answers, rewrite, paywall, code, busy, error) with 300
  lines of tests. `phaseOf` derives where the visitor is; nothing stores a step.
- `features/redpen/components/RedPenFlow.tsx` (393 lines) does the fetching and renders every phase stacked on one page,
  scrolling to each new part. It also holds the Pro panel, the vault sheet and the voice sheet.
- The server already gives what the new screens need: per-sentence sources (`sentences`), numbers and names nobody gave
  (`unsupported`), score before and after, locked channels. No API or prompt changes in slice 1.

## ADR-001: one step at a time, on the same reducer

- **Decision**: add `step` and `questionIndex` to `FlowState`. Steps: `home`, `draft`, `marked`, `question`, `post`.
  Waits, the limit screen and the failed screen are drawn from `busy`, `paywall` and `error` on top of a step, as today.
  Data actions (`roastSucceeded`, `questionsSucceeded`, `rewriteSucceeded`) also move the step forward. New actions:
  `goTo` (from Back or a link), `next`, `skip`.
- **Why not a new state machine**: the reducer's rules (a new roast clears the fix, a rejected code stays in the field, a
  reset keeps the code) are tested and paid for; the new screens change what is shown, not those rules.
- **Guard**: `goTo` is clamped by a pure `reachableStep(state, wanted)`: no `post` without a rewrite, no `question` past
  the last one, no `marked` without a roast. A stale Back entry can't open an empty screen.
- `phaseOf` stays for the wait copy; `scrollToRef` goes (each step starts at the top).

## ADR-002: Back goes one step back and loses nothing (US1.4)

- **Decision**: each step change calls `history.pushState({ plainspoke: step, q })` on the same URL; `popstate` dispatches
  `goTo`. Answers and the draft live in the reducer, so moving between steps never clears them. Next 14.2 keeps its own
  router state when the page calls `pushState` (supported since 14.1), so `/pricing` and `/pay/*` links still work.
- **Rejected**: `?step=` in the URL. A shared or reloaded link would point at a step whose data isn't there.
- **Focus**: on each step change the step's single `h1` takes focus (`tabIndex=-1`), so screen readers hear the new step
  (FR-007). Scroll goes to the top.

## ADR-003: the tab keeps the work (FR-005)

- **Decision**: the flow's data (draft, roast, questions, answers, rewrite, step, question index) is saved to
  `sessionStorage` after each change and read back on load, under one key with a version number. Bad JSON, an old
  version or more than 200 KB is dropped silently and the flow starts at Home.
- **Why**: "keep this tab open and finish tomorrow" and "your answers are still here" must hold after a reload, which the
  in-memory reducer alone does not do. `sessionStorage` belongs to the tab, is never sent anywhere, and is gone when the
  tab closes, matching what the screens promise and the privacy line.
- **Not saved**: the Pro code (already in `localStorage`), `busy`, `error`. A request that was in flight at reload is
  not resumed; the step shows its button again.

## ADR-004: questions one at a time, and the at-least-one-answer rule

- The question step shows `questions.items[questionIndex]` with "N of M" (M is what the server returned, 1 to 3).
  **Next** stores the answer and moves on; on the last question the button reads "Write my post". **Skip** moves on and
  sends that answer empty. **Write it now** sends the answers given so far.
- The server refuses a rewrite with no answer at all (`fixRewriteRequestSchema`), and that rule is what keeps the post
  true. So "Write it now" shows only once one answer has text, and if every question is skipped the last screen keeps
  "Write my post" disabled with the line "Answer at least one, even in a few words." (copy file). **Founder to confirm.**
- `FixQuestions.tsx` (all at once) is replaced by `QuestionStep.tsx`, not kept beside it.

## ADR-005: Home in slice 1 (spec Q1)

- Talking and typing a story come in slice 2, so slice 1 Home shows "I have a draft" as its one filled button, with the
  headline, subline, privacy line and the made-up "what was said, and what we wrote" example from the canvas.
  "Tell us what happened" is added above it in slice 2, when it has somewhere to go. No dead button ships.
- The example posts chips go: the canvas has none, and Home's example does their job. They are not in US5.

## ADR-006: what moves off the post screen until slice 3

- "Your post" shows only what the canvas shows: the post (editable, sentences tappable for their source), the number we
  can't trace with "Take it out", "Post on LinkedIn" (filled), Copy, the score change, "Share before and after", and
  "Versions for X and Threads (Pro)".
- The vault save prompt, the vault sheet and the voice sheet still work (US5) but sit behind one text link under the
  buttons, "Saved facts and voice", which opens today's components unchanged. Slice 3 gives them the After posting and
  Saved screens and removes the link.
- "Share before and after" opens today's `ShareBar` in slice 1; slice 4 replaces it with the card.
- "Take it out" removes the sentence holding the untraced number from the editable text (pure function, tested). It
  never edits other sentences.

## ADR-007: waits and failures

- Questions loading: "Looking for what's missing" with the draft shown under it. Writing: "Writing your post" with the
  draft and the answers shown, "Using only what you told us". After 8 s each adds "Taking longer than usual." (FR-003),
  one timer hook reused by both.
- Post failed (any rewrite error except 402 and a rejected code): "The post didn't come out right" with the answers
  quoted, "Try again" (filled) and "Change my answers" (back to question 1). The line "this didn't use a free post" is
  true because spec 009 releases the reservation on failure (`QuotaGuard.reserve`/`release`); a test on the route
  confirms it before the copy ships.
- Free posts used up (402): its own screen with today's `Paywall` (Pro code field, Get Pro); answers stay (ADR-003).
- Locked tap on X and Threads: the Pro panel opens under it, as today.

## Files

| File | Change |
|---|---|
| `lib/flow/types.ts`, `reducer.ts` | `step`, `questionIndex`, actions `goTo`, `next`, `skip`; data actions move the step |
| `lib/flow/steps.ts` (new) | `reachableStep`, `canWriteNow` (pure) |
| `lib/flow/persist.ts` (new) | save and restore for `sessionStorage`, storage passed in (testable without a browser) |
| `lib/sources/takeOut.ts` (new) | remove the sentence holding an untraced number |
| `features/redpen/useFlowActions.ts` (new) | roast, questions, rewrite requests moved out of `RedPenFlow` unchanged |
| `features/redpen/useStepHistory.ts` (new) | `pushState`, `popstate`, heading focus |
| `features/redpen/useSlowAfter.ts` (new) | true after 8 s of one wait |
| `features/redpen/components/steps/*.tsx` (new) | `HomeStep`, `DraftStep`, `MarkedStep`, `QuestionStep`, `PostStep`, `WaitStep`, `LimitStep`, `FailedStep` |
| `features/redpen/components/StepFlow.tsx` (new) | renders the one current step; replaces `RedPenFlow.tsx` (deleted) |
| `features/redpen/copy.ts` | all new screen text from the canvas |
| `features/offer/components/OfferPage.tsx` | renders `StepFlow` |
| `features/redpen/components/FixQuestions.tsx` | deleted (replaced by `QuestionStep`) |
| `frontend/package.json` | new test files in the test script |

Unchanged: API routes, prompts, `Paywall`, `AccessCodeForm`, `ChannelVersions`, `SentenceSources`, vault, voice,
`/pricing`, `/pay/*`, `/r`, legal pages.

## Tests

- Unit (node test runner, written first and seen failing): reducer step moves for every action, Back after each step
  keeps answers and the draft, `reachableStep` for stale entries, Skip and Write it now with the one-answer rule,
  persist round trip plus bad JSON, old version and size cap, `takeOut` on one, two and zero matches.
- Route test: a failed rewrite does not use a free post (ADR-007).
- In the browser (Playwright through the browse tool, local and then the deploy preview), at 390 and 1440: the whole
  draft path, Back at each step, reload on a question keeps the answers, a 402 (free posts at 0 in a local store), a Pro
  code, a locked tap, the vault and voice behind their link. Screenshots of each screen beside its canvas screen go in
  the PR (SC-001). Overflow checked at 360, 768, 1024 (SC-004).
- There are no automated Playwright suites in the repo today (SC-003 assumed some); the browser checks above are manual
  runs with screenshots, said so in the PR.

## Order

1. Reducer, steps, persist, takeOut with tests. 2. Hooks (actions moved, history, slow timer). 3. Step screens and copy,
one at a time against the canvas. 4. Swap `OfferPage` to `StepFlow`, delete `RedPenFlow` and `FixQuestions`.
5. Gates (tests, lint, types, build), browser checks, draft PR via `scripts/pr.sh`.

## Constitution check

Copy in `copy.ts`, prompts untouched, pure logic in `lib/` with injected storage, each step one component with one job,
no duplicate of the old flow left behind.

## Risks

- **SC-002 counts 4 screens to "Your post"**; with three questions the full path is Home, Draft, Marked, Q1, Q2, Q3,
  Post (7). It is 4 only through "Write it now" at Q1. Decided: SC-002 counts the "Write it now" path (see below).
- iOS Safari's back swipe with same-URL `pushState`: checked on the founder's phone on the preview before merge.
- The 12-10 beta runs on today's page; this PR stays a draft until the founder approves the merge.

## Rollback

One PR; reverting it brings back `RedPenFlow`. No data, API or settings change.

## Founder's decisions (2026-12-09)

- Plan and tasks approved.
- ADR-004: when every question is skipped, "Write my post" stays disabled with "Answer at least one, even in a few words."
- SC-002 reads as: at most 4 screens from Home to "Your post" through "Write it now" on the first question; the full
  path with three questions is 7.
