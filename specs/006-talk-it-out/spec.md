# Feature Specification: Talk it out

**Feature Branch**: `006-talk-it-out` · **Created**: 2026-12-07 · **Status**: Approved by the founder, 2026-12-07
**Evidence**: docs/research/06_CAMERA_SHY_AND_TALKING.md

## Purpose
Let someone who can explain their work aloud, but won't go on camera and stalls at a blank box, get one true post out of
about two minutes of talking. No video, and the recording is never published.

**Outcome**: from pressing record to a post they would publish in under five minutes.

## User Stories
1. **(P1) Speak a post.** As a consultant with no draft, I talk about something from my week and get a post made from what I said.
2. **(P1) Fix what it heard.** I see my words as text and correct them before anything is written, so a misheard number never gets in.
3. **(P2) Speak my answers.** I can answer the follow-up questions by talking too.

## Acceptance Criteria
- AC1. Recording starts only when I press the button, shows that it is on and how long is left, and stops at 2 minutes.
- AC2. I can read and edit the transcript, shown in English even if I spoke Hindi or Hinglish. Nothing is written until I confirm it.
- AC3. After I confirm, I get two or three questions about the vague parts, then the post, as in the flow today.
- AC4. Every sentence shows its source; numbers and names I never said are flagged.
- AC5. Microphone refused, missing or silent: one plain line says what happened, and typing still works.
- AC6. Too little or unreadable speech is refused before a post is written and costs no fix.
- AC7. One spoken post costs one fix. A failed transcription costs none.
- AC8. Works at 390 and 1440, by keyboard, and in Chrome on Android and Safari on iPhone, checked on real phones.

## Constraints
- MUST say, before the first recording, where the audio goes, and the privacy policy must match.
- MUST NOT keep the audio once it is transcribed, or log audio or transcript text.
- MUST NOT add a paid service.
- MUST keep the current typed flow unchanged.
- **Out of scope**: video, avatars, voice cloning, audio posts, scheduling, direct posting, accounts, uploading old recordings.

## Success Measures
Of 20 invited people: 10 speak a post, 5 publish one, 3 pay. Counted by asking them; no new tracking.

## Decisions (founder, 2026-12-07)
1. Language: people may **speak** English, Hindi or Hinglish; the post comes out in **English**.
2. Access: free users can speak a post within their 3 daily fixes.
3. Timing: the beta launches on 12-10 without this. It ships the week after.
4. Price: ₹499 a month and ₹4,990 a year for the beta. Changed separately, not part of this feature.

## Changes after the first try (approved by the founder, 2026-12-08)
The founder tried the preview: the recording failed, there was too much before recording, a long wait, and too many steps after.
1. **Fewer steps before.** The notice panel goes. A short line by the button always says who gets the recording, with the privacy
   link. Pressing the button leads straight to the browser's own microphone prompt, which we can't remove.
2. **A shorter, clearer wait.** Groq first, Gemini if Groq fails (chosen by the founder, 2026-12-08; ADR-001 and ADR-005 change once
   the real clips pass). If it takes more than 8 seconds, the page says so and that the recording is safe in this tab.
3. **One screen after.** The transcript and its questions appear together, with one button, "Write my post". Answers are optional
   for a spoken post (today one is required; typed posts keep that rule).
   Nothing is written before that button, so AC2 holds. AC3 changes: the questions no longer wait for a confirm, so one may be
   about a word the visitor then corrects. Each recording of a post also uses a questions call, even if it is discarded.
