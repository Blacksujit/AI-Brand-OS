# Tasks: Talk it out

**Plan**: [plan.md](./plan.md) | **Status**: Approved by the founder, 2026-12-07

Paths are under `frontend/`. Tests come first and must fail for the expected reason. `lib/talk/talk.test.ts` joins the `test`
script in `package.json`.

## Step 1: Transcribe (ADR-001, 002, 004, 005)
- [x] T001 Tests with a fake model: English text returned, nothing heard, bad JSON, over 3,000 characters, one retry on 429
      and 503 only, never a second retry
- [x] T002 Optional audio on `CompletionRequest`, sent by `lib/llm/gemini.ts`; text-only requests keep the same body (test)
- [x] T003 `lib/prompts/talk.ts` (`talk-1`), `lib/talk/{schema,transcriber}.ts`
- [x] T004 `app/api/transcribe/route.ts`: type and size, cap of 20 a day per IP in its own store, no key, model. Both tries and
      the wait fit in 30 s. Logs hold status and reason only. Tests for each status, and that no fix is charged (AC7)
- [ ] T005 5 or more real speech clips from public datasets with transcripts (English with an Indian accent, Hindi, Hinglish; names
      and numbers in each), kept out of git. One lasts about 2 minutes. Compare every name and number with the transcript, and
      look for missing parts. **Stop here if they are often wrong.**
      Changed by the founder, 2026-12-07: public samples instead of their own phone recordings. These clips don't come from our
      recorder on a phone, so T019 is now the first real test of that.

Found in step 1 (real model, synthetic voices, 2026-12-07):
- Hinglish came back untranslated 6 of 6 times until the prompt asked for the language first; then English 10 of 10.
- "Meera" is still often "Mira". Fillers often stay in. Numbers were right in every run.
- One of four 2-minute runs was about 25% shorter. The sample is a looped clip, so T005 has to show if speech gets lost.
- Quick repeated calls got 429 from Gemini; about 12 a minute did not. This is for T018, and applies to the typed flow too.

## Step 2: Record (ADR-006, AC1, AC5)
- [x] T006 Tests with a fake recorder and clock: stop at 2 minutes, refused, no microphone, failed then "Try again" with the
      same audio, microphone released on stop, error and leaving
- [x] T007 `lib/talk/recorder.ts`, then `features/talk/useRecorder.ts`
- [x] T008 `features/talk/{api,copy}.ts` and `TalkButton.tsx`: notice before the first recording, time left, stop by keyboard,
      state announced to screen readers, no button without recorder support

## Step 3: Spoken post (ADR-003, AC2 to AC4, AC6, AC7)
- [ ] T009 Reducer tests: transcript fills the box and clears the old result; confirm goes to questions without a roast; reset
      and typing your own post leave spoken mode; the typed flow's tests pass unchanged
- [ ] T010 `spoken` in `lib/flow`. `RedPenFlow.tsx` shows the status line and "start again" only when there is a roast; make
      both work without one
- [ ] T011 Tests, then `spoken` in `lib/fix/{schema,coach}.ts`, the rewrite prompt and its version, and the route: `before` is
      null; without `spoken` the prompt is identical to today's
- [ ] T012 "from what you said" on source chips; the result page reads well with no "before" score
- [ ] T013 Junk or too-short speech is refused on confirm and costs no fix (test)

## Step 4: Spoken answers (P2)
- [ ] T014 `TalkButton` on each question, 30 seconds. The text is added to what is already typed; over 400 characters it stays
      for the visitor to shorten. Only one recording at a time

## Step 5: Privacy and checks (AC8)
- [ ] T015 `/legal/privacy` and the FAQ cover audio: sent to Google, not stored by us, Google may keep it and people may review it.
      Same meaning as the notice in T008
- [ ] T016 Tests, lint, `tsc` and build
- [ ] T017 Playwright with a fake microphone at 1440 and 390, local then deploy preview; look at every screenshot; run the typed
      flow again
- [ ] T018 Check the Gemini project's limits against 20 people
      Found 2026-12-07 with the local key: free tier, 15 requests a minute for the whole project, per model
      (gemini-3.5-flash-lite). A typed post takes 3 or 4 calls, so about 4 or 5 posts a minute across all visitors. On a 429
      the rewrite retries at once, without waiting, and is likely to fail again. Open: the daily limit, and whether
      production uses the same project.
- [ ] T019 **Founder**: one spoken post in Chrome on Android and one in Safari on iPhone, on the preview, before merging

## Order
T001 to T005 come first. T006 to T008 may be built while waiting for the recordings; T009 onwards waits for T005 to pass.
Step 4 can be dropped without affecting the rest.
