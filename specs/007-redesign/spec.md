# Feature Specification: Plainspoke redesign, one step per screen

**Feature**: 007-redesign
**Created**: 2026-12-09
**Status**: Approved by the founder 2026-12-09 (questions 1 and 2 answered; question 3 open). Slice 1 plan and tasks approved 2026-12-09. The founder asked on 2026-12-09 to build "the UI revamp which we designed in
the wireframes" and ship fast.
**Input**: `docs/design/03_PRODUCT_BLUEPRINT.md` (sections 1 to 8, founder's decisions of 2026-12-08) and the 47 designed screens on
the canvas https://claude.ai/artifact/N7Zdgerg9Ro6AjghKimVFe (read 2026-12-09, version 1796764622-caa5).

## Purpose

Today's home page sells the roast. People pay for the finished post. The page also stacks every step below the last (4,400 px on a
spoken result), shows all questions at once, and puts eight things around "Post it". The redesign leads with the job someone came
for, *tell us what happened, get a post that sounds like you*, and gives each step its own screen with one filled button.

The 12-10 beta launches on today's page (blueprint, decision 2). This spec is the work that starts right after it.

## The screens (source of truth: the canvas)

Phone (390) and desktop (1440) versions of each, built to match the canvas:
Home, Recording, Type it instead, Check the text, Marked draft, Draft empty, Question (1 to 3, one at a time), Your post (spoken and
from a draft), After posting, Saved, Share (before/after card), Card page (`/r`).
States: microphone blocked, questions loading, writing, writing slow (after 8 s), write failed, post failed, a number we can't
trace, sentence source, free fixes used up, Saved empty, return visit, after adding voice posts.

**Founder's edit on the canvas (2026-12-09)**: on the phone Share screen, "Share on LinkedIn" moved below "Copy link" and "Use another
line". The build follows the edited order: the links first, then the full-width button at the bottom.

## User stories

### US1 (P1): Start from a draft, leave with a better post
1. Given a visitor on Home, when they tap "I have a draft" and paste a post, then they see it marked in red with its score, a
   one-line "what it actually says", and the buttons "Fix it" and "Share score".
2. When they tap "Fix it", one question shows at a time ("1 of 3"), with Next, Skip and "Write it now".
3. Then "Your post" shows the post with one filled button "Post on LinkedIn", plus Copy, the score change (78 -> 12), "Share
   before/after" and "Other versions". Nothing else competes with it.
4. The browser's Back button goes one step back and loses nothing typed.

### US2 (P1): Start by telling what happened
1. Given a visitor on Home, the first, filled button is "Tell us what happened".
2. Tapping it asks for the microphone only then. Recording is full screen with the time left and the prompt, then "Check the text"
   shows the transcript, editable, with numbers and names underlined.
3. If the microphone is blocked, or they prefer to type, "Type it instead" takes the same story typed, and the flow continues the
   same way: questions, then the post.
4. Every claim in the post traces to something they said; a sentence we can't trace is marked red, with "Take it out".

### US3 (P2): After the first post
1. After "Post on LinkedIn" or Copy, one offer shows, the first that applies: keep the facts for next time, else add 2 old posts so
   the next one sounds more like them.
2. "Saved" (facts, voice, Pro code) is its own page, linked in the header once something is saved.
3. A return visit with saved facts greets them with "What happened this week?".

### US4 (P2): Sharing that makes the sharer look good
1. "Share before/after" makes a card with their worst line struck out, the true line under it and both scores. They see exactly
   which text becomes public before sharing.
2. The card page (`/r`) shows the card and one button, "Check yours", which opens Home with the draft box open.

### US5 (P1): Nothing that works today breaks
Pro codes, the 3 free fixes a day, the paywall on a locked tap, the vault, voice, X and Threads versions, `/pricing`, `/pay/*`,
the legal pages and old `/r` links keep working.

## Requirements

- FR-001: Each step replaces the one before; one screen, one question, one filled button (blueprint 3, rule 1).
- FR-002: Nothing is asked before it is needed: microphone on tap, Pro on a locked tap, voice and facts after the first post.
- FR-003: Every wait shows their own words being worked on, never a spinner alone; after 8 s the slow state says so.
- FR-004: The privacy line where data enters stays one line and stays true (names Google, and Groq only if text can reach Groq).
- FR-005: The limit screen ("keep this tab open and finish tomorrow") and the failed screen ("this didn't use a free post") are
  promises: the answers survive in the tab, and a failed write does not count against the quota.
- FR-006: Text, colours and type come from `/DESIGN.md`, updated from the canvas first; copy lives in `copy.ts` files, prompts stay
  in `lib/prompts`.
- FR-007: Keyboard and screen reader: every step has a heading that takes focus on change; tap targets at least 44 px.

## Success criteria

- SC-001: Each built screen matches its canvas screen at 390 and 1440 (side-by-side screenshots in the PR).
- SC-002: From Home to "Your post" on the draft path takes at most 4 screens through "Write it now" (7 with all three questions) with no scrolling past the fold on a 390 x 844 phone.
- SC-003: All existing unit tests and the Playwright checks for Pro codes, quota and pay pages still pass.
- SC-004: No layout shift or sideways overflow at 360, 390, 768, 1024 and 1440.

## Out of scope

Accounts, new paid features, the score-only share card, pricing page redesign, the X and Threads screens and the voice-posts
screen (none of these are designed yet; they keep today's look until they are).

## Open questions (founder)

1. **Talking.** The main button needs the talking work (PR #21, 19 commits, conflicts with main, not tested on real phones).
   Recommended: build in slices so the draft path (US1) ships first on today's working code, and rebase #21 in parallel; the main
   button opens "Type it instead" until talking passes your two phones, then switches to the microphone. Typing a story still needs
   the story path from #21, so that part of #21 is merged with slice 2.
2. **Build order.** Recommended slices, each one PR checked on a deploy preview: (1) Home, Marked draft, questions one at a time,
   Your post; (2) Type it instead, Check the text, Recording; (3) After posting, Saved, return visit; (4) Share card and card page.
3. **Measuring.** Blueprint 6 asks for counts (started, finished, posted, shared, opened Pro). Recommended: Netlify's built-in
   counts only for now (free, no text), a real tool after the first paying users.

## Founder's decisions (2026-12-09)

- Spec approved: go on to DESIGN.md, plan and tasks.
- Q1: draft path first. PR #21 is rebased in parallel; the main button opens "Type it instead" until talking passes the founder's
  two phones.
- Q2: slice order approved as recommended.
- Q3: not answered yet.
