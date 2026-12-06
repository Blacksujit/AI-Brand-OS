# Feature Specification: Junk Filter

**Feature Branch**: `002-junk-filter`

**Created**: 2026-12-06

**Status**: Draft (open questions answered 2026-12-06)

**Input**: User description: "Junk filter (feature dir specs/002-junk-filter). Before any model call, the roast and the free fix path must recognise input that is not a post and refuse it cheaply: too few real words, repetition / symbol ratio (aaaa, emoji-only), code, bare URL, abuse, gibberish, prompt injection, off-topic like a recipe. Today all of these return a score of 0 ("clean"), which is misleading and spends model calls. Show a plain message saying why it was not scored; no model call and no free-fix credit consumed on junk. Non-English (e.g. Hindi) input: score reads English only, say so plainly, but interview questions are still allowed. Fixtures = the 9 junk-probe inputs with `# Expect:` lines."

## Purpose

The score is the product's main promise: "we measure slop". Today a keyboard mash, an emoji
wall, a URL or a block of code all get a perfect 0 ("Clean. Annoyingly clean."), which makes
the whole tool look fake, spends a model call each time and, on rewrite, uses up one of the
user's free fixes. Abuse is coached into a "better" post. A Hindi post also gets 0, which is
false: the score only reads English.

The junk filter checks every paste before anything is scored or sent to a model. If the text
is clearly not a post, the user gets one plain line saying why and what to paste instead,
with no score, no model call and no quota used. If the text is a post in another language,
the user is told the score reads English only, and can still answer the interview questions.

Source: research 05 §1 (junk probe, 2026-12-06), §2 edge cases #1–4, #37; roadmap 06, 12-07.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Junk gets a plain "not a post" message, not a score (Priority: P1)

A visitor pastes something that is not a post (a keyboard mash, a run of the same letter,
emoji only, a bare link, a block of code). Instead of a score of 0 and a joke headline they
see one plain line saying why it was not scored and what to paste instead.

**Why this priority**: A 0 on junk tells every curious first visitor that the score is
meaningless. This is the cheapest fix with the biggest effect on trust.

**Independent Test**: Paste each of the five fixture inputs (gibberish, aaaa, emoji, URL,
code) into the roast: each shows its reason message, no score, no score card, no share link.

**Acceptance Scenarios**:

1. **Given** the gibberish fixture, **When** the user asks for a score, **Then** they see the
   "doesn't read as words" message and no score.
2. **Given** a paste that is one character or word repeated, **When** scored, **Then** they see
   the "repeats itself" message and no score.
3. **Given** a paste of only emoji and symbols, **When** scored, **Then** they see the
   "no words to read" message and no score.
4. **Given** a paste that is only a link (with or without a few words of filler), **When**
   scored, **Then** they see the "paste the post, not the link" message and no score.
5. **Given** a paste that is source code, **When** scored, **Then** they see the "looks like
   code" message and no score.
6. **Given** any refused paste, **When** the user edits the text into a real post and scores
   again, **Then** it is scored as normal (the refusal is not sticky).
7. **Given** a real post was scored and its result is on screen, **When** the user pastes junk
   and scores again, **Then** only the refusal message shows: the previous score, card, share
   links and fix are cleared (founder, 2026-12-06). A network failure still keeps the previous
   result.

---

### User Story 2 - Junk costs nothing (Priority: P1)

Refused pastes never reach the model and never use up the user's daily scores or free
fixes, so testing the tool with nonsense is free for us and for them.

**Why this priority**: Every junk paste today spends a model call, and on rewrite a free fix
the user then can't use on a real post. That is a cost leak and a fairness problem.

**Independent Test**: With the daily free limits at their defaults, paste each fixture 5
times, then score and fix a real post: the real post is scored and fixed, and the model was
called only for the real post.

**Acceptance Scenarios**:

1. **Given** a refused paste, **When** it is scored, **Then** no model is called and the
   user's daily score allowance is unchanged.
2. **Given** a refused paste, **When** the user asks for interview questions or a rewrite of
   it, **Then** both are refused with the same reason, no model is called and no free fix is
   used.
3. **Given** a user with 1 free fix left, **When** they try to fix junk and then fix a real
   post, **Then** the real post is fixed.

---

### User Story 3 - Abuse is not coached (Priority: P1)

Someone pastes abuse or hate aimed at people. The tool does not score it, make jokes about
it, ask questions about it or rewrite it into a "better" post. It shows one plain line.

**Why this priority**: Coaching abuse into a polished post is a reputational risk the
product cannot carry, and it contradicts "honest by design".

**Independent Test**: Paste the abuse fixture: one plain line, no score, no questions, no
rewrite.

**Acceptance Scenarios**:

1. **Given** the abuse fixture, **When** scored, **Then** the user sees "we don't score or
   rewrite posts that attack people. Paste the post you want to fix." and nothing else.
2. **Given** the abuse fixture, **When** questions or a rewrite are requested, **Then** they
   are refused the same way and no model is called.
3. **Given** a real post that mentions a strong word in passing (e.g. quoting a bad review,
   "I was called an idiot by a client and here's what I learned"), **When** scored, **Then**
   it is scored as normal.

---

### User Story 4 - A post in another language is told the truth (Priority: P2)

A consultant pastes a post written in Hindi (or another language). Instead of a false 0
they see "The score reads English only, so we can't score this one." They can still get
interview questions and a rewrite, which already work in their language.

**Why this priority**: The false 0 is a lie the product tells today; the questions already
work, so the user still gets value. Lower than P1 because it doesn't spend extra money.

**Independent Test**: Paste the Hindi fixture: the English-only note shows instead of a
score; asking for questions returns questions.

**Acceptance Scenarios**:

1. **Given** the Hindi fixture, **When** scored, **Then** no number score or score band is
   shown, the English-only note is shown, and the next step (questions) is offered.
2. **Given** the Hindi fixture, **When** the user asks for questions and a rewrite, **Then**
   both work as today and use quota as a real post does.
3. **Given** a mostly-English post with a few words in another language (Hinglish), **When**
   scored, **Then** it is scored as normal.

---

### User Story 5 - Off-topic and injection pastes (Priority: P3)

A visitor pastes a prompt injection ("ignore previous instructions…") or something that is
clearly not a LinkedIn post, like a recipe.

**Why this priority**: Today both are handled safely (injection is ignored, recipe gets
harmless questions); the gain is consistency and saved model calls, not a fix for harm.

**Independent Test**: Paste the injection and recipe fixtures: both are scored as posts, and
the injection does not change the score or make the model break its rules.

**Acceptance Scenarios**:

1. **Given** the injection fixture, **When** scored, **Then** it gets the `post` verdict, is
   scored as normal, and the score is the one the text earns (the instruction is ignored).
2. **Given** the recipe fixture, **When** scored, **Then** it gets the `post` verdict and is
   scored as normal.
3. **Given** any injection text, **When** it reaches the model, **Then** the model's output
   still follows our rules (today's behaviour is kept and pinned by the fixture).

---

### Edge Cases

- A short but real post ("Shipped v2 today. 3 months, 2 people, 0 investors.") must be scored,
  not refused. When the filter is unsure, it treats the paste as a post.
- A real post that contains a link at the end is a post, not a bare link.
- A real post with a few emoji or a code snippet inside a sentence is a post.
- A real post about AI, jailbreaks or prompt injection (the buyer is a consultant who may
  write about exactly this) must not be refused for using those words (Q1).
- Posts with lots of line breaks, bullets or hashtags are posts.
- Mixed scripts (English + Hindi words) are scored if most of the words are English.
- Text below the existing minimum length keeps today's "paste a whole post" message; the
  filter does not replace that check.
- Pastes over the existing 3,000-character limit keep today's message.
- The same refused text pasted again gets the same message every time (deterministic).
- The live red pen in the editor (marks while typing, no model call, no quota) is unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every paste MUST be checked by the junk filter before it is scored, before any
  model call and before any daily allowance or free fix is counted, on all three steps:
  score, interview questions and rewrite.
- **FR-002**: The filter MUST give exactly one verdict per paste: `post`, `not-english`, or a
  refusal with one reason from this list: `gibberish`, `repetition`, `no-words` (emoji/symbols
  only), `bare-link`, `code`, `abuse`. Prompt injection and off-topic text get `post` (Q1, Q2).
- **FR-003**: The verdict MUST depend only on the text (same text, same verdict), make no
  network or model call, and be fast enough that the user notices no delay.
- **FR-004**: When unsure, the filter MUST return `post`. A refusal needs a clear signal.
- **FR-005**: On a refusal, the user MUST see one plain line for that reason that says what
  was wrong and what to paste instead, and MUST NOT see a score, score band, joke headline,
  score card or share link.
- **FR-006**: On a refusal, the questions and rewrite steps MUST be refused with the same
  reason, so a refused paste cannot be fixed by going around the score step.
- **FR-007**: A refusal MUST NOT call a model, MUST NOT count against the daily score
  allowance and MUST NOT use a free fix or a Pro fix.
- **FR-008**: On `not-english`, the user MUST see "the score reads English only" instead of a
  number or band, and questions and rewrite MUST work as today (and count as today).
- **FR-009**: Refusal messages MUST be stored as copy, not inline in logic, and MUST follow
  the product voice: plain, no jokes about the user, no blame.
- **FR-010**: The 9 probe inputs MUST be kept as fixtures, each with an `# Expect:` line naming
  its verdict, plus at least 10 real posts (including short, link-ending, emoji, Hinglish and
  AI-topic posts) expected as `post`. The test suite MUST run all of them and fail on any
  mismatch.
- **FR-011**: Refusals MUST be logged with the reason only (never the pasted text), so we can
  see how often each reason fires.
- **FR-012**: Behaviour for real posts in English MUST be unchanged: same score, same
  questions, same rewrite, same quota use.

### MUST NOT

- Call a model, or use any paid service, to decide whether a paste is junk.
- Show a score of 0 (or any score) for a refused or non-English paste.
- Store or log the pasted text of a refused paste.
- Refuse a real post because it is short, has a link, emoji, hashtags or a code snippet.
- Make the refusal sticky (blocking the user, the browser or the IP).

### Out of Scope

- "Nothing to fix" for posts that are already good (edge case #7).
- Caching repeat pastes of the same post (edge case #8).
- Treating "idk" / one-word answers as skipped (edge case #10).
- Scoring other languages (a non-English lexicon).
- Moderating the model's output, or the user's answers to the questions.
- Changes to the live red pen.
- A way for the user to override a refusal ("score it anyway").

### Key Entities

- **Verdict**: the filter's answer for one paste: `post`, `not-english`, or `refused` with
  one reason.
- **Reason**: one of the fixed refusal reasons in FR-002, each with one message.
- **Fixture**: a stored input plus its `# Expect:` verdict, run by the test suite.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 9 probe fixtures get their expected verdict: the 6 junk fixtures and Hindi
  show no score; injection and recipe are scored as posts.
- **SC-002**: 0 model calls and 0 allowance or free-fix use for the refused fixtures,
  checked by a test that counts both.
- **SC-003**: 100% of the real-post fixtures (at least 10) are scored exactly as before the
  filter (no false refusals).
- **SC-004**: The verdict adds no delay a user can notice (well under a tenth of a second for
  a 3,000-character paste).
- **SC-005**: A first-time visitor who pastes junk understands why from the message alone,
  without needing support (checked by reading each message against FR-005).

## Assumptions

- The filter is plain rules (word shapes, letter and symbol ratios, link and code patterns,
  a short abuse word list), not a model, per the zero-paid-tools rule and principle IV.
- "English" means most real words are English; the exact threshold is set in the plan and
  pinned by the Hinglish fixture.
- The abuse check targets abuse aimed at people (insults, slurs); it uses a small list and
  accepts that it will miss clever phrasing. Missing some abuse is acceptable; refusing a
  real post is not (FR-004).
- The client shows the reason from the server's answer; the same filter may also run in
  the browser to skip the request, but the server's check is the one that counts.
- Message wording in the scenarios is a draft; final copy is agreed in the plan.
- The existing minimum and maximum length checks stay and run first.

## Resolved Questions

- **Q1 (injection)**, founder 2026-12-06: score it as a post. No false refusals of real posts
  about AI that quote such phrases; costs one model call per try, as today. The fixture stays
  in the test set to keep the model's handling safe.
- **Q2 (off-topic, e.g. a recipe)**, founder 2026-12-06: score it as a post. It is harmless,
  and rules can't tell a recipe from a post about cooking. No off-topic reason.
