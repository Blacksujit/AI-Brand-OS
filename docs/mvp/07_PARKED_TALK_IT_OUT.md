# Parked: talk it out (spec 006, PR #21)

Decision 2026-12-10: PR #21 is closed unmerged. The work is kept on branch `006-talk-it-out` (origin) and is not deleted.

## Why
- Written against the old `RedPenFlow` screen, which the one-screen-per-step redesign (PR #30) deleted. `git merge origin/main` conflicts in 12 files, including the flow reducer, the LLM layer, privacy page and copy.
- It sends the visitor's voice to Gemini and Groq. That needs a privacy review before it is live, and no pilot user has asked for it.
- The 12-10 gate (docs/gtm/PILOT_5_CONSULTANTS.md): no new features until 5 consultants have tried the core flow and said whether they would pay.

## Revive it only if
Pilot users say typing is the blocker ("I would post more if I could just say it"). Then do it as a new spec on top of the step flow, reusing the old branch as reference.

## Port plan (from the half-done merge)
1. Branch from main; `git checkout origin/006-talk-it-out -- frontend/lib/talk frontend/features/talk frontend/app/api/talk specs/006-talk-it-out` (check the exact paths with `git diff --stat origin/main...origin/006-talk-it-out`).
2. LLM layer: keep main's `fromEnv.ts` and `gemini.ts`, add `audio?: CompletionAudio` to `CompletionRequest`, and `model?` to `createLlmFromEnv(timeoutMs, model?)`.
3. Reducer: keep the spoken pieces (`spoken`, `askingAbout`, `transcribed`, `spokenQuestionsSucceeded/Failed`, `answerSpoken`, `isSpokenPost`, `postToRewrite`, `hasLongAnswer`) next to the step fields. `transcribed` must set `step: "draft"` or the next step, and `reachableStep` must know a spoken post has questions without a roast.
4. UI: add `TalkButton` to `DraftStep` and to answers on the question step; after a transcript, show it in the draft box and move on when the questions arrive; the rewrite is made from `postToRewrite(state)`.
5. Privacy page: add the voice disclosure beside main's text. Update README.
6. Gates: npm test (incl. lib/talk tests), tsc, eslint, next build, browser check at 390 with a real recording.
