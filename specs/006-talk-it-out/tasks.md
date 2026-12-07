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
- [x] T005 5 or more real speech clips from public datasets with transcripts (English with an Indian accent, Hindi, Hinglish; names
      and numbers in each), kept out of git. One lasts about 2 minutes. Compare every name and number with the transcript, and
      look for missing parts. **Stop here if they are often wrong.**
      Changed by the founder, 2026-12-07: public samples instead of their own phone recordings. These clips don't come from our
      recorder on a phone, so T019 is now the first real test of that.

Found in step 1 (real model, synthetic voices, 2026-12-07):
- Hinglish came back untranslated 6 of 6 times until the prompt asked for the language first; then English 10 of 10.
- "Meera" is still often "Mira". Fillers often stay in. Numbers were right in every run.
- One of four 2-minute runs was about 25% shorter. The sample is a looped clip, so T005 has to show if speech gets lost.
- Quick repeated calls got 429 from Gemini; about 12 a minute did not. This is for T018, and applies to the typed flow too.

Found in T005 (13 public clips, all CC BY: 5 FLEURS Hindi, 3 MUCS Hinglish, 5 from a World Economic Forum panel; 2026-12-07):
- Numbers were right apart from one version number in one run. Well-known names were right; rarer ones were often misspelled.
  One run lost a "not", so the visitor's check matters.
- `talk-1` left Hindi or Hinglish untranslated in 7 of 17 runs. `talk-2` writes down the original first: all 16 runs that gave
  readable text were in English, one reply was broken JSON. No 2-minute clip lost a part.
- **gemini-3.5-flash-lite is too unreliable for audio.** 2-minute recordings, with the one retry: 4 of 22 worked. Tiny text
  calls in between: 21 of 22. Single calls on the long Hinglish clips: `talk-1` 4 of 10, `talk-2` 1 of 10, too few to tell
  if the prompt matters.
- gemini-3.1-flash-lite with `talk-2`, all clips and silence, no retry: 22 of 28 worked. Five of the failures were 13 s timeouts,
  which we don't retry. It left out fillers and got more names right, but turned one rare name into two people.
  gemini-3.8-flash: 0 of 8, gemini-2.5-flash-lite: 404. The founder approved 3.1-flash-lite for
  recordings, with a retry on a timeout (ADR-005).
- With both in place, all clips twice: 25 of 30 worked, 9 of them on the retry. 4 of the 5 failures took 27 s, and the 2-minute
  English clip failed both times. Check this again at T017, with the wait a visitor sees.

## Step 2: Record (ADR-006, AC1, AC5)
- [x] T006 Tests with a fake recorder and clock: stop at 2 minutes, refused, no microphone, failed then "Try again" with the
      same audio, microphone released on stop, error and leaving
- [x] T007 `lib/talk/recorder.ts`, then `features/talk/useRecorder.ts`
- [x] T008 `features/talk/{api,copy}.ts` and `TalkButton.tsx`: notice before the first recording, time left, stop by keyboard,
      state announced to screen readers, no button without recorder support

## Step 3: Spoken post (ADR-003, AC2 to AC4, AC6, AC7)
- [x] T009 Reducer tests: transcript fills the box and clears the old result; confirm goes to questions without a roast; reset
      and typing your own post leave spoken mode; the typed flow's tests pass unchanged
- [x] T010 `spoken` in `lib/flow`. `RedPenFlow.tsx` shows the status line and "start again" only when there is a roast; make
      both work without one
- [x] T011 Tests, then `spoken` in `lib/fix/{schema,coach}.ts`, the rewrite prompt and its version, and the route: `before` is
      null; without `spoken` the prompt is identical to today's
- [x] T012 "from what you said" on source chips; the result page reads well with no "before" score
- [x] T013 Junk or too-short speech is refused on confirm and costs no fix (test)

Found in step 3 (local site, real model for questions and rewrite, transcript faked in the browser; 2026-12-07):
- The flow works at 1440 and 390. One direct rewrite turned "Meera found most of them" into "Meera and I had to fix about 400
  records", and all its sentences still counted as sourced. The source check sees words, not who did what. Try more real
  transcripts at T017.

## Step 4: Spoken answers (P2)
- [x] T014 `TalkButton` on each question, 30 seconds. The text is added to what is already typed; over 400 characters it stays
      for the visitor to shorten. Only one recording at a time

## Step 5: Privacy and checks (AC8)
- [x] T015 `/legal/privacy` and the FAQ cover audio: sent to Google, not stored by us, Google may keep it and people may review it.
      Same meaning as the notice in T008
- [x] T016 Tests, lint, `tsc` and build
- [ ] T017 Playwright with a fake microphone at 1440 and 390, local then deploy preview; look at every screenshot; run the typed
      flow again
      Local part done 2026-12-07 on a production build with the API mocked: spoken answers, privacy and FAQ 34 of 34, typed flow
      42 of 42. Open: the deploy preview, and real recordings through the page with the wait a visitor sees.
- [ ] T018 Check the Gemini project's limits against 20 people
      Found 2026-12-07 with the local key: free tier, 15 requests a minute for the whole project, per model
      (gemini-3.5-flash-lite). A typed post takes 3 or 4 calls, so about 4 or 5 posts a minute across all visitors. On a 429
      the rewrite retries at once, without waiting, and is likely to fail again. Open: the daily limit, and whether
      production uses the same project.
      Typed flow, 2026-12-07, 15 made-up posts 20 s apart (5 with a Pro code): 15 of 15 rewrites worked, 14 within 3.5 s and
      one in 15 s. Roast and questions don't retry: 7 of those 30 calls fell back to standard text (six 503s, one bad JSON).
- [ ] T019 **Founder**: one spoken post in Chrome on Android and one in Safari on iPhone, on the preview, before merging

## Step 6: After the first try (ADR-007 to 009; approved by the founder, 2026-12-08)
Tests come first here too. T023 to T025 don't need the Groq key.
- [ ] T020 22 clips through Groq: names, numbers, Hindi, Hinglish, silence, noise, time, and the account's free limits.
      **Stop here if names or numbers are often wrong.**
      Found 2026-12-08: one-call translation 22 of 22 answered in 0.2 to 1.9 s; English good, Hindi and Hinglish not good enough.
      Two steps, 15 clips: all answered, about 1 to 6 s in total, all in English. Numbers were right except in the cricket clip (two
      files), heard as Urdu; with `language=hi` they were right. Rare names are often misspelled. One clip reversed who helped whom
      and lost its last event. Limits in this account's reply headers: speech 2,000 requests a day and 7,200 audio seconds (an hour,
      by the docs); text 1,000 requests a day and 8,000 tokens a minute. Open: the rule for silence and noise, and the
      "ask again in Hindi" rule run as one piece.
- [ ] T021 Groq and Gemini transcribers and the order between them: Groq works; Groq fails, then Gemini; both fail; no Groq key; silence;
      never over 30 s; logs hold the provider and reason only
      Found 2026-12-08, production build, real Groq: 19 of 19 speech clips became English in 1.0 to 6.3 s; the 3 quiet ones were
      refused. On 20 clips the silence rule had not seen: 10 of 10 noises refused, 10 of 10 short cuts of speech kept. The noise was
      made with ffmpeg, not recorded. With a wrong Groq key the route went on to Gemini, which was over its daily limit (429), so it
      answered 503 in under 1 s. **Still open before ticking: a real answer from the backup, `gemini-3.5-flash`.**
- [x] T022 The line by the button, `/legal/privacy` and the FAQ name Groq and Google; the notice panel and its flag go
      The Groq text follows its docs and services agreement as read on 2026-12-08, and is true with Zero Data Retention on or off.
- [x] T023 The "taking longer" line after 8 s
- [x] T024 Reducer and schema: questions asked on arrival, the corrected text is what is sent, late replies ignored, no answers
      allowed only when spoken, a 400 for short text doesn't open the Pro panel. Typed flow tests pass unchanged
- [x] T025 One screen in `RedPenFlow.tsx` and `FixQuestions.tsx`, with one main button
      Found 2026-12-08, production build, API mocked, 1440 and 390: 32 of 32. The post can be written while the questions are still
      coming; they are then ignored. Emptying the box before writing drops the questions and answers, or the uncorrected
      transcript could be sent. The short text with a Pro code is covered by unit tests only.
- [ ] T026 Real audio through the page on the preview at 1440 and 390, nothing mocked; a number corrected after the questions
      arrive must be the one in the post; typed flow again. Needs `GROQ_API_KEY` in Netlify (founder's OK)

## Order
T001 to T005 come first. T006 to T008 may be built while waiting for the recordings; T009 onwards waits for T005 to pass.
Step 4 can be dropped without affecting the rest.
