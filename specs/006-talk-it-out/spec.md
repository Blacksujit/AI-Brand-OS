# Feature Specification: Talk it out

**Feature Branch**: `006-talk-it-out` · **Created**: 2026-12-07 · **Status**: Draft, waiting for the founder's approval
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
- AC2. I can read and edit the transcript. Nothing is written until I confirm it.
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

## Open Questions (founder)
1. "Post in our language": your own way of speaking, or posts written in Hindi/Hinglish? Draft assumes you may **speak** English,
   Hindi or Hinglish and the post comes out in **English**.
2. Free or Pro? Draft assumes free users can speak within their 3 daily fixes, because trying it is what sells it.
3. Ship before 12-10, or launch on time and add it the week after? Recommended: launch on time.
4. Price: ₹499 a month and ₹4,990 a year for the beta, or keep ₹999 and ₹9,990?
