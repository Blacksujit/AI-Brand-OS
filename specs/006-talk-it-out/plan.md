# Implementation Plan: Talk it out

**Branch**: `006-talk-it-out` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md) | **Status**: Approved by the founder, 2026-12-07

## Summary

A "Talk instead" button on the home page records up to 2 minutes. `POST /api/transcribe` turns the audio into English text,
which lands in the box the visitor already types in. They correct it and confirm, then the questions and the rewrite run as
they do today. No new provider, dependency, database or stored audio.

```
Talk instead ── MediaRecorder (2 min) ── POST /api/transcribe ── Gemini ── text in the post box
                                                                              │ visitor corrects, confirms
                                         /api/fix/questions ── answers (typed or spoken) ── /api/fix/rewrite {spoken: true}
```

## What was tested first (2026-12-07, our key, gemini-3.5-flash-lite, synthetic voices)

| Sample | Result |
|---|---|
| English, 120 s, WebM/Opus 32 kbps (467 KB) and MP4/AAC 128 kbps (1.2 MB) | both read, 2.9 s each, about 3,100 tokens in |
| Hinglish and Hindi, short | correct English; "chaudah" became 14, "saadhe teen lakh" became 3.5 lakh |
| 15 s of silence, 15 s of noise | `heard: false`, no invented text |
| A name | "Meera" came back as "Mira" in 2 of 4 English runs |
| Availability | 2 of the first 6 calls returned 503 "high demand"; both samples worked when sent again later |

Not tested: real people, accents, background talk, real phones. Files were made with ffmpeg, not a browser recorder.

## Architecture Decisions

### ADR-001: Gemini transcribes
- **Decision**: use the Gemini API we already call. Audio goes to the same company as the text does today.
- **Rejected**: Groq Whisper (a second processor to disclose, another key; its data terms were not checked). The browser's own
  speech recognition (support varies by browser, and the browser vendor gets the audio). Whisper in the browser (a large
  download on a phone).
- **Consequence**: on the free tier Google may keep the recording and people may review it. A voice is more personal than text,
  so the notice before the first recording says this plainly, and `/legal/privacy` and the FAQ say the same.

### ADR-002: Transcribe and translate in one call
- **Context**: the source check compares English words. Against Hindi text it would mark every sentence unsourced.
- **Decision**: the model returns `{ heard, language, original, english }`; we read `heard` and `english`. Writing down the
  original first makes it translate (T005). `english` keeps every number, name and claim, and `original` is dropped. The visitor
  corrects that English text, and it becomes the source.
- **Consequence**: a Hindi speaker checks a translation, not their exact words. The label above the box says so.

### ADR-003: Reuse the typed flow
- **Decision**: the transcript goes into the existing box. Confirming goes straight to the questions, with no roast, because
  scoring someone's speech for clichés helps nobody. The rewrite request gets an optional `spoken: true`. It adds a section to
  the prompt (order the story, drop repeats, add nothing) and sets `before` to null. Without it, the prompt is unchanged.
- **Rejected**: a separate page and writer like the brief. It would copy the questions, paywall and saved-code handling.
- **Consequence**: source chips need "from what you said" instead of "from your post".

### ADR-004: Transcribing is free but capped
- **Decision**: only the rewrite charges a fix, as now. Transcription has its own limit of 20 a day per IP address, enough for
  3 posts with every answer spoken. Like the fix count it is kept in memory per server instance, so it slows abuse, not stops it.

### ADR-005: One retry, and a model of its own
- **Model** (approved by the founder, 2026-12-07): `gemini-3.1-flash-lite` for recordings only, because the default model failed
  most 2-minute ones (T005). `GEMINI_MODEL` doesn't change it. Google lists 2027-05-07 as its earliest shutdown date.
- **Decision**: retry once after 1 second, only for 429, 503 and a 13 s timeout, inside the route's 30 seconds. If it fails again, the recording
  stays in the page's memory with a "Try again" button, so nobody has to repeat themselves. Leaving the page discards it.

### ADR-006: Recording is a small state machine
- **Decision**: `lib/talk/recorder.ts` is pure: idle, asking, recording, sending, failed, with the recorder and clock passed in.
  It picks the first supported type of `audio/webm;codecs=opus` and `audio/mp4`. A React hook connects it to the browser and
  releases the microphone on stop, error and leaving the page. With no recorder support the button isn't shown.

## Changes after the first try (approved by the founder, 2026-12-08; the two Groq steps in ADR-007 came after that)

On the preview 4 of 4 real clips failed, because gemini-3.1-flash-lite was overloaded (0 of 15 in direct calls that night).

### ADR-007: Groq first, Gemini behind it (replaces ADR-001 and ADR-005 once T020 passes)
- **Decision**: two Groq calls. `whisper-large-v3` on `/audio/transcriptions` writes down the original words. If it names a language
  other than English or Hindi, it is asked once more with `language=hi`. Then `openai/gpt-oss-120b` returns the English text. All
  Groq calls together get 9 s. If they fail, one try with `gemini-3.5-flash`, 19 s, with today's prompt. Both fit in the route's
  30 s. No third try; "Try again" stays.
- **Rejected**: Groq's one-call `/audio/translations`. On our clips it left parts of two Hinglish clips in Hindi, lost the "fours" in
  "11 fours" and turned "saved" into "left" (T020).
- **Why not flash-lite as the backup**: it is the model that failed. `gemini-3.5-flash` answered every call within its limit in 6 to
  17 s, but has about 20 free calls a day, shared with `gemini-3.6-flash`. So it covers a short Groq outage, not a whole day.
- **Design**: `Transcriber` becomes an interface with a Groq and a Gemini version, and a third that tries them in order. Without
  `GROQ_API_KEY` only Gemini is used, so a missing key can't break the route.
- **Silence**: Whisper can invent words. On noise it wrote "Thank you." or a subtitle credit, and on silence "you" or ".";
  `no_speech_prob` does not separate these from speech (0.11 for noise, 0.68 for a real clip). The rule (`lib/talk/silence.ts`): nothing was
  heard when there are no words, or every segment is a guess (logprob below -1), or at most 5 words all score 0.1 or more for "no
  speech" and are a known invention or not English, Hindi or Urdu. Using the score alone lost "510 million" in a short real clip.
  "Nothing heard" from Groq does not go on to Gemini.
- **Consequence**: two companies may get the recording. The line by the button, the privacy policy and the FAQ name both.

### ADR-008: One line instead of the notice panel
- **Decision**: one line under the post box, above the talk button, covers typed text and recordings (founder, 2026-12-08: the
  longer notes read like a warning). It names Google and Groq, says they may keep or review it, and to leave out anything
  confidential. The privacy policy has the details. The accepted flag in browser storage is no longer used.
- **Consequence**: the visitor no longer clicks to accept. The text is there before the first recording, as the spec requires.

### ADR-009: Transcript, questions and one button on one screen
- **Decision**: when the transcript arrives the page asks for questions at once. "Write my post" sends **the text in the box at
  that moment**, not the text the questions were made from. Otherwise a corrected number would be ignored.
- If the questions fail, the button still works without them. A late reply for an older transcript is ignored.
- `answers` may be empty only when `spoken` is true. Typed posts keep the rule of one answer.
- The rewrite route already refuses junk and short text before charging a fix; the page shows the spoken messages for that (AC6).
  A too-short text sent with a Pro code must not open the "wrong code" panel, as any 400 with a code does today.
- **Risk**: an answered question may quote a word that was then corrected, and the writer sees both. Checked with the real model in T026.

### Waiting
After 8 s of sending: "Taking longer than usual. Your recording is safe in this tab." It is announced to screen readers once.

## API: `POST /api/transcribe`

Request: the audio as the raw body, `content-type` `audio/webm` or `audio/mp4`, at most 3 MB (Netlify's limit is about 4.5 MB
of binary data). Order: type and size (400), daily cap (429), no key (503), model call, then the checks below.

| Status | Body |
|---|---|
| 200 | `{ "text": "...", "promptVersion": "talk-groq-1" or "talk-2" (Gemini) }`, at most 3,000 characters |
| 400 / 429 / 503 | `{ "error": "validation" / "limit" / "unavailable", "message": "..." }` |
| 422 | `{ "error": "not_heard", "message": "..." }` when nothing was heard |

Too little or junk speech in a post is refused by the existing length check and junk filter when the visitor confirms, before
any fix is charged. Logs hold the status and reason only, never audio or text.

`POST /api/fix/rewrite` gains `spoken?: boolean`. Spoken answers stop at 30 seconds; text over 400 characters stays in the
field for the visitor to shorten.

**Database**: none. **Browser storage**: none (the notice flag went with ADR-008).

## Constitution Check

I: this plan precedes code. II: recorder, transcriber and route are separate, with dependencies passed in. III: the prompt is
`lib/prompts/talk.ts` with a version. IV: `lib/talk` runs under `node --test` with fakes. V: the corrected transcript is the only
new source. VI: strict `tsc`. No paid tool. No conflicts.

## Files

```
frontend/lib/talk/{recorder,transcriber,schema}.ts, talk.test.ts
frontend/lib/prompts/talk.ts                    transcription prompt and the "spoken" rewrite section
frontend/lib/llm/{types,gemini}.ts              optional audio on a request
frontend/app/api/transcribe/route.ts
frontend/features/talk/{api,copy,useRecorder}.ts, components/TalkButton.tsx
changed: lib/flow, lib/fix/{schema,coach}.ts, app/api/fix/rewrite, features/{redpen,sources,offer}, app/legal/privacy
```

## Order and risks

1. Transcriber and route. 2. Recorder and button. 3. Flow and `spoken` rewrite. 4. Spoken answers (P2). 5. Privacy copy, then
checks on the preview at 1440 and 390, then the founder on a real Android phone and iPhone.

- **Main risk**: real Indian-accented speech on a phone. Step 1 ends with 5 real recordings from the founder; if names and
  numbers are often wrong, we stop and reconsider the provider.
- **Free quota**: audio shares the Gemini limit with every other feature. Check the project's limits before inviting 20 people.

## Sources
https://ai.google.dev/gemini-api/docs/audio , https://docs.netlify.com/build/functions/configuration/ ,
https://caniuse.com/mediarecorder (read as search summaries)
