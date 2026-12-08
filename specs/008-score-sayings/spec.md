# Feature Specification: The score knows common sayings

**Feature**: 008-score-sayings (007 is kept for the redesign)
**Created**: 2026-12-08
**Status**: Approved by the founder 2026-12-08, built on `008-score-sayings`
**Input**: Founder, 2026-12-08: the test post scored 0, the page said "Clean. Annoyingly clean.", and it
was not clear what to do next.

## Purpose

A visitor pastes a post full of sayings, gets 0, reads praise and leaves. The score is the first thing
they see, so a false 0 loses the people Fix it was made for.

Measured on 2026-12-08 with the real scorer, on our 18 made-up test posts (8 "keep", 10 "typed"):

- 10 of 18 score 0. One is "Consistency is key in sales. [...] Success is a marathon, not a sprint."
- "It's not just a tool. Here's the thing." scores 16 with straight apostrophes and 0 with curly ones (’).
  The phrase list only has straight ones.
- With a score of 0 the page also says "The score comes from the shape of the post", which is wrong at 0.
  The standard text can say "Specific enough that a model couldn't have guessed it", which nothing checked.

## User stories

### US1 (P1): Sayings are marked and counted
1. Given the founder's post ("Always follow your passion and the money will follow."), when scored, then the
   saying is struck in red and the score is above 0.
2. Given a post with no listed phrase or saying, then its score is the same as today.
3. Given a saying the author argues against ("I used to believe that the customer is always right. I don't
   any more."), then that line is not marked.
4. Given a listed phrase or saying with a curly apostrophe, then it is marked and counted like a straight one.

### US2 (P1): A 0 tells you what to do next
1. Given a score of 0, then the page says "No buzzwords or common sayings found. Your own details can still
   make it stronger." with the Fix it button directly below it, before the roast notes.
2. Given a score of 0 and no AI roast, then the standard text claims only what the scorer checked.
3. Given a score above 0, then the page layout is the same as today.

## Requirements

- FR-001: Sayings are a separate list from the AI phrases, kept as data. A saying is a full phrase
  ("teamwork makes the dream work"), never a single common word.
- FR-002: Sayings are their own signal, "Common sayings": 8 points each, at most 24. Points for today's
  signals don't change.
- FR-003: Leave out any saying people often quote to disagree with, or that is also a plain statement of fact.
- FR-004: Curly and straight apostrophes match each other, in scoring and in the red marks.
- FR-005: The live score, the roast, the before and after scores of a rewrite, and the voice checks all use
  the same lists, so one post never shows two scores.
- FR-006: The standard roast has a line for sayings, and the standard questions can ask about one.
- FR-007: No new model call, no new dependency, no post text stored.

## What changes for existing users

- Posts with sayings or curly apostrophes score higher than before. Share links already made keep their
  old score, because it is signed into the link.
- A rewrite that keeps a saying now shows it in its "after" score. That is correct, and will be visible.

## Success criteria

- SC-001: The founder's post and the "advice", "hiring ask" and "feeling that is real" test posts score above 0.
- SC-002: Run the list over at least 1,000 public, human-written texts (Hacker News comments, free API) and
  read every hit. Remove any saying that marks a good line wrongly. These are not LinkedIn posts, so this
  finds bad entries; it does not prove the rate on real customers' posts.
- SC-003: Time to score a post of the maximum length is measured before and after, because it runs while typing.
- SC-004: The 0 screen is checked at phone and desktop width.

## Out of scope

Detecting sayings that are not on the list, sayings in other languages, changing the score bands, and
general filler such as "The energy was electric". Some vague posts will still score 0; US2 is for them.
