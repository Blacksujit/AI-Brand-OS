# Feature Specification: Fact Vault

**Feature Branch**: `001-fact-vault`

**Created**: 2026-12-06

**Status**: Draft (open questions answered 2026-12-06)

**Input**: User description: "Fact vault (spec 05 §2.1, §3 step 6, 12-07). Keep the answers a consultant gives to the interview questions as facts they own, in their browser, so later rewrites use them without asking again."

## Purpose

A consultant's real details (numbers, clients, results) are what make a post theirs, but today
they type them into the interview questions and lose them after one rewrite. The vault keeps
those answers so every later rewrite can use them, and only them, with no retyping and nothing
invented.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keep my answers after a rewrite (Priority: P1)

After a rewrite, the user sees "Keep these answers for next week?" and saves the answers they
gave in one tap. When they come back later, even after closing the browser, the answers are
still there as facts.

**Why this priority**: Without saving there is no vault; this is the whole moat.

**Independent Test**: Do one rewrite with 2 answers, tap save, reload the page: 2 facts are
listed with the question each one answered.

**Acceptance Scenarios**:

1. **Given** a finished rewrite with 2 answered questions, **When** the user taps save,
   **Then** 2 facts are stored and the save prompt confirms it.
2. **Given** saved facts, **When** the user reloads or returns another day in the same
   browser, **Then** the same facts are shown.
3. **Given** a rewrite where a question was skipped, **When** the user saves, **Then** only
   answered questions become facts.
4. **Given** answers already saved from this rewrite, **When** the save prompt is shown again,
   **Then** saving does not create duplicates.

---

### User Story 2 - Later rewrites use my facts (Priority: P1)

When the user fixes a new post, the rewrite may use their saved facts as well as the new post
and new answers, and nothing else.

**Why this priority**: Saving only pays off if the facts improve the next post.

**Independent Test**: Save a fact with a specific number, fix a new post about the same topic
without repeating the number, and check the rewrite request carries the fact and the rewrite
can use it; no number appears that is not in the post, answers or facts.

**Acceptance Scenarios**:

1. **Given** saved facts, **When** the user rewrites a post, **Then** the facts are sent
   with the rewrite (at most 12).
2. **Given** a rewrite that uses a number from a saved fact, **When** the result is checked
   for unsupported numbers, **Then** that number is not flagged.
3. **Given** no saved facts, **When** the user rewrites, **Then** the rewrite works exactly as
   it does today.

---

### User Story 3 - See, edit and delete my facts (Priority: P2)

The user can open their vault, read every fact, correct the wording of one, or delete one.

**Why this priority**: The user must own and trust what gets reused; a wrong fact reused every
week is worse than none.

**Independent Test**: With 3 saved facts, edit one and delete one, reload: 2 facts remain and
the edited one shows the new text.

**Acceptance Scenarios**:

1. **Given** saved facts, **When** the user edits a fact's text and saves, **Then** the new
   text is kept and used in later rewrites.
2. **Given** saved facts, **When** the user deletes one, **Then** it is gone after a reload
   and is no longer sent with rewrites.
3. **Given** an edit that leaves the text empty, **When** the user saves it, **Then** the
   edit is refused with a message (delete is the way to remove a fact).

---

### User Story 4 - Back up and restore my vault (Priority: P2)

The user downloads their vault as a file and can load that file back, so a cleared browser or
a new laptop does not lose months of facts.

**Why this priority**: Facts live only in one browser; a paying user must not be able to lose
them.

**Independent Test**: Export with 3 facts, clear the vault, import the file: the 3 facts are
back.

**Acceptance Scenarios**:

1. **Given** saved facts, **When** the user exports, **Then** a file with every fact
   downloads.
2. **Given** an exported file, **When** the user imports it into an empty vault, **Then**
   every fact is restored.
3. **Given** a file that is not a vault export, or is damaged, **When** the user imports it,
   **Then** nothing changes and a message says the file could not be read.
4. **Given** an import that contains facts already in the vault, **When** it is imported,
   **Then** no duplicates are created.

---

### User Story 5 - Free limit of 10 facts (Priority: P3)

Free users keep up to 10 facts. Trying to add an 11th opens the paywall. Users with an access
code (Pro) have no limit.

**Why this priority**: A Pro reason to pay, but the vault is useful without it.

**Independent Test**: As a free user with 10 facts, save another answer: the paywall opens and
the vault still holds 10.

**Acceptance Scenarios**:

1. **Given** a free user with 10 facts, **When** they try to save more, **Then** the paywall
   opens and nothing more is saved.
   **Given** a free user with 8 facts, **When** they save 3 answers, **Then** 2 are saved, the
   paywall opens, and it says 1 answer was not saved.
2. **Given** a Pro user, **When** they save beyond 10 facts, **Then** the facts are kept.
3. **Given** a free user sending more facts than the free limit (for example after their
   code expired), **When** the server receives the rewrite, **Then** it uses only the free
   allowance.

### Edge Cases

- The browser refuses storage (private mode, full storage): the save says the facts are kept
  for this visit only.
- Stored vault data is damaged or from an unknown version: the vault opens empty, without an
  error page.
- An answer longer than the per-fact limit: it is refused with a clear message, not cut
  silently.
- An import from a Pro vault into a free browser with more than 10 facts: facts are added
  until the vault holds 10, then the paywall opens and says how many were not imported.
- More than 12 facts saved (Pro): only the 12 that best match the post go with one rewrite
  (FR-006).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After a rewrite with at least one answered question, the system MUST offer a
  one-tap save of those answers.
- **FR-002**: Each answered question MUST become one fact, keeping the answer text, the
  question it answered, and the date it was given.
- **FR-003**: Facts MUST persist in the user's browser across reloads and visits.
- **FR-004**: Saving the same answer twice MUST NOT create a duplicate fact.
- **FR-005**: Users MUST be able to view all facts, edit a fact's text, and delete a fact.
- **FR-006**: Every rewrite MUST send the user's facts, at most 12 per request. When more than
  12 are saved, the 12 sent MUST be those sharing the most words with the post being fixed
  (common words ignored, no model call); ties, and facts with no shared words, go newest
  first.
- **FR-007**: The rewrite MUST NOT use any fact that was not sent; numbers that come from sent
  facts MUST NOT be flagged as unsupported.
- **FR-008**: Users MUST be able to export all facts to a file and import such a file.
- **FR-009**: Import MUST validate the file, reject unreadable files without changing the
  vault, and skip duplicates.
- **FR-010**: Free users MUST be limited to 10 facts. A save or import that would exceed it
  MUST keep the facts that fit (in the order given), then open the paywall and say how many
  were not kept; it MUST NOT discard the facts that fit. Users with a valid access code MUST have no fact limit.
- **FR-011**: The server MUST enforce the request limits (12 facts, per-fact length) and cut
  a request without a valid access code to the free allowance.
- **FR-012**: When storage is refused, the system MUST say the facts are kept for this visit
  only.

### Key Entities

- **Fact**: one thing the user said happened: its text, the question it answered (if any), and
  when it was given.
- **Vault**: the user's collection of facts in this browser, with a format version so damaged
  or old data can be detected.
- **Vault export**: a file holding the whole vault, readable back by import.

## Constraints

**MUST**
- Use only facts the user gave; the vault never generates, guesses or rewords facts on its own.
- Keep every save to one tap; nothing to configure first.
- Work for a user with no vault exactly as the product works today.

**MUST NOT**
- Store facts on the server or send them anywhere except inside the user's own rewrite request.
- Ask the user to sort facts into categories or tag them.
- Open the paywall on arrival or on viewing the vault; only on an attempt to exceed the limit.
- Cut or alter a fact's text without telling the user.

**Out of Scope**
- Source chips showing which fact each sentence came from (12-08).
- Interview questions that target gaps in the vault.
- The Monday brief.
- Accounts, cloud storage and sync across devices (Track B).
- Tracking which posts used which fact, a post log, and the repeat-story check.
- Choosing facts by relevance with a model or embeddings.
- Adding facts by hand outside the interview (only answers become facts).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Saving answers after a rewrite takes one tap and under 2 seconds.
- **SC-002**: 100% of saved facts are still present after a reload and after a browser
  restart.
- **SC-003**: A rewrite that uses a number from a saved fact flags 0 of those numbers as
  unsupported.
- **SC-004**: Export then import into an empty vault restores 100% of facts with identical
  text.
- **SC-005**: No rewrite request ever carries more than 12 facts.

## Assumptions

- One fact per answered question; the fact keeps the question so it reads in context.
- Fact kinds (win, number, lesson, client, story) from spec 05 §6 are not part of this
  feature: assigning them would need either a model call or user configuration.
- The per-fact length limit matches the existing answer length limit of the interview.
- Duplicate means the same answer text to the same question, ignoring case and surrounding
  spaces.
- Import adds to the existing vault (merge), it does not replace it.
- Pro is identified the same way as today: a saved access code.

## Resolved Questions

1. **Which 12 facts go with a rewrite when there are more than 12?** Founder, 2026-12-06:
   the 12 sharing the most words with the post (no model call). See FR-006.
2. **What happens when a save or import would take a free user past 10 facts?** Founder,
   2026-12-06: save what fits, then open the paywall and say how many were not kept. See
   FR-010.
