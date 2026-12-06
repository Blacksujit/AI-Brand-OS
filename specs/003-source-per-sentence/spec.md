# Feature Specification: Source per Sentence

**Feature Branch**: `003-source-per-sentence`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Source per sentence (roadmap 06, 12-08; research 05 #15, #16, #18; spec 05 §2.1). After a "Fix it" rewrite, every sentence shows where it came from: the post, an answer, or a saved fact. A sentence that can't be traced is marked in red. Attribution is worked out by comparing words, numbers and names with the sources, never by asking the model. Extend the invented-number check to names. Warn before posting a post that names someone. Free for everyone (founder, 2026-12-06). No new storage, no extra model calls. Done when an invented name or number is flagged and the scores match /api/roast."

## Purpose

The question every author asks before posting a rewrite is "did it invent something?" Today
the product only checks numbers: an invented client name, colleague or product goes through
unflagged, and the author has to reread every line against their own notes to trust it.

Source per sentence answers the question line by line. Under the rewrite, each sentence shows
where it came from ("from your post", "from your answer", "from your facts, 3 Dec"). A
sentence that carries a claim no source backs is marked in red so the author checks it before
posting. Names are checked the way numbers are today: an invented one is flagged and the
rewrite is retried once. And because a consultant's post often names a client, the author is
asked once whether naming them is OK before posting.

This is the visible proof behind "honest by design" (constitution principle V), so it is free
for everyone.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where each sentence came from (Priority: P1)

After a rewrite, the author sees every sentence of the new post with a short source chip: from
their post, from one of their answers (with the question it answered), or from a saved fact
(with the date it was saved). They can check the whole post against their own words in a few
seconds instead of rereading it against their notes.

**Why this priority**: This is the feature. Without it the author has to take the rewrite on
trust.

**Independent Test**: Roast a post, answer two questions, rewrite. Every sentence of the
rewrite appears with a chip, and each chip names a source that actually contains that
sentence's details.

**Acceptance Scenarios**:

1. **Given** a rewrite whose sentence reuses the details of an answer, **When** the result
   shows, **Then** that sentence carries "from your answer" and, on hover or tap, the question
   it answered.
2. **Given** a rewrite whose sentence keeps the details of the original post, **When** the
   result shows, **Then** that sentence carries "from your post".
3. **Given** a rewrite that used a saved fact, **When** the result shows, **Then** the
   sentence using it carries "from your facts" with the date that fact was saved.
4. **Given** a sentence that combines details from two sources, **When** the result shows,
   **Then** it carries both chips (never more than two).
5. **Given** a short linking sentence with no details of its own (for example "Here's what
   happened."), **When** the result shows, **Then** it carries no chip and is not marked red.

---

### User Story 2 - Unsourced claims are marked in red (Priority: P1)

A sentence that makes a claim none of the sources back (a detail, number or name found in
none of them) is shown in red with "unsourced: check this" so the author fixes or removes it
before posting.

**Why this priority**: Marking what can't be traced is what makes the chips trustworthy;
the constitution requires a claim that can't be traced to be flagged visibly.

**Independent Test**: Use a rewrite (fixture) containing one sentence with details from no
source. That sentence, and only that one, is red.

**Acceptance Scenarios**:

1. **Given** a sentence whose details appear in no source, **When** the result shows,
   **Then** it is marked red as unsourced and carries no source chip.
2. **Given** a sentence that reuses a source's details in different words, **When** the
   result shows, **Then** it is not marked red.
3. **Given** a rewrite in which every sentence is traced, **When** the result shows,
   **Then** nothing is red and a line says every sentence was traced to the author's words.
4. **Given** a voiced rewrite, **When** a sentence takes a detail only from one of the
   author's example posts, **Then** it is marked unsourced: example posts set the style,
   they are not a source of facts.

---

### User Story 3 - Invented names are caught like invented numbers (Priority: P1)

A person, company, client or product name in the rewrite that appears in none of the sources
is treated like an invented number today: the rewrite is retried once with that problem
pointed out, and if the name survives the retry it is flagged on the result for the author
to check.

**Why this priority**: An invented client or colleague is worse than an invented number,
and today nothing catches it. Roadmap done-when: "an invented name or number is flagged".

**Independent Test**: With the model mocked to return a rewrite naming "Brightdesk" when no
source mentions it, the retry is requested with that name pointed out; if the second draft
still names it, the result flags "Brightdesk" for checking.

**Acceptance Scenarios**:

1. **Given** a first draft with a name found in no source, **When** the rewrite runs,
   **Then** it is retried once, the retry instruction names that name, and no further
   attempts are made.
2. **Given** the retry still contains the invented name, **When** the result shows,
   **Then** the name appears in the "check these" list next to any invented numbers.
3. **Given** a name that appears in the post, an answer or a saved fact (including as a
   possessive, such as "Ana's"), **When** the rewrite uses it, **Then** it is not flagged.
4. **Given** capitalised words that are not names (the first word of a sentence, "I", days,
   months, common acronyms such as "AI" or "CEO", well-known platforms such as LinkedIn),
   **When** the rewrite uses them, **Then** they are not flagged as names.
5. **Given** the X and Threads versions (Pro), **When** they contain an invented name,
   **Then** it is flagged in the same list, as invented numbers in them are today.

---

### User Story 4 - "Contains a name: OK to publish?" (Priority: P2)

When the rewrite names a person, company or client (even one the author gave), a short note
near the Post button lists those names and asks whether it's OK to publish them. It never
blocks posting or copying.

**Why this priority**: Consultants often name a client in a draft who hasn't agreed to be
named in public. It's a one-line reminder at the moment of posting, cheap and useful, but
the post is still the author's call.

**Independent Test**: Rewrite with an answer that names "Ana at Brightdesk". The note
"Contains a name: Ana, Brightdesk. OK to publish?" shows near Post; Post and Copy still work
without dismissing it.

**Acceptance Scenarios**:

1. **Given** a rewrite naming one or more people or companies, **When** the result shows,
   **Then** the note lists each distinct name once, in order of first appearance.
2. **Given** a rewrite with no names, **When** the result shows, **Then** no note shows.
3. **Given** the note is showing, **When** the author taps Post or Copy, **Then** the action
   works exactly as without the note.

---

### User Story 5 - Before and after scores match the roast (Priority: P3)

The before and after Slop Scores on the result are the same numbers the roast gives for the
same texts, so the "before → after" proof can't be challenged by pasting the rewrite into the
roast.

**Why this priority**: The scores already exist; this story guards that they stay
consistent. Roadmap done-when: "scores match /api/roast".

**Independent Test**: For a set of fixture posts and rewrites, the result's before score
equals the roast score of the original post, and the after score equals the roast score of
the rewrite.

**Acceptance Scenarios**:

1. **Given** a rewrite, **When** the original post is roasted, **Then** its score equals the
   result's before score.
2. **Given** a rewrite, **When** the rewritten post is roasted as delivered, **Then** its
   score equals the result's after score.

---

### Edge Cases

- **The author edits the rewrite.** The result text is editable. Chips describe the rewrite
  as delivered; once the author edits it, a line says "Sources show the rewrite as written;
  your edits aren't checked." The author's own words are not claims to verify against
  themselves.
- **No facts and no answers with details** (all questions skipped but one short answer):
  chips can only point to the post or that answer; everything else is checked the same way.
- **Non-English post or a script without capital letters**: chips still work from shared
  words and numbers; the name check and the name note are skipped, not guessed.
- **A name spelled differently** from its source (case, possessive, trailing punctuation):
  treated as the same name. A different spelling ("Anna" for "Ana") is flagged.
- **Name at the start of a sentence**: the first word of a sentence is capitalised anyway,
  so it is checked as a name only if it isn't a common word ("Brightdesk signed…" is
  checked; "Today we…" is not).
- **Bulleted or one-line-per-item posts**: each line counts as a sentence.
- **A number or name inside a sentence otherwise taken from a source**: the sentence is red
  if any one of its numbers or names is unsourced; the chip still shows where the rest came
  from in the hover text.
- **Very long rewrite** (at the post length limit): chips appear for every sentence with no
  noticeable wait.
- **Rewrite fails** (quota, model down): no chips, no note; today's error handling applies.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After every successful rewrite, the result MUST show every sentence of the
  main post with its source: the post, an answer (with its question), or a saved fact (with
  its saved date), at most two sources per sentence.
- **FR-002**: Sources MUST be worked out by comparing each sentence's words, numbers and
  names with the sources: the original post, the answers sent with this rewrite and the
  saved facts sent with it. The model MUST NOT be asked to label its own sources.
- **FR-003**: A sentence MUST be marked unsourced (red, with "check this") when it contains a
  number or name found in no source, or when it shares too few details with every source to
  be traced. Linking sentences with no details of their own MUST NOT be marked red and carry
  no chip.
- **FR-004**: The author's voice example posts MUST NOT count as a source of facts.
- **FR-005**: A name in the rewrite (main post and X/Threads versions) found in no source
  MUST be treated as an invented claim: it triggers the same single retry as an invented
  number, and any that remain MUST be listed with invented numbers under "check these".
- **FR-006**: Name matching MUST ignore case, possessive "'s" and surrounding punctuation,
  and MUST NOT treat sentence-initial common words, "I", days, months, common acronyms or a
  short list of well-known platforms as names.
- **FR-007**: When the rewrite contains one or more names, sourced or not, the result MUST
  show "Contains a name: <names>. OK to publish?" near the Post button, listing each
  distinct name once. It MUST NOT block or delay Post or Copy.
- **FR-008**: The before and after scores MUST equal the roast's score for the original post
  and for the delivered rewrite.
- **FR-009**: Once the author edits the rewrite, the result MUST say the sources describe
  the rewrite as written.
- **FR-010**: Everything in this feature MUST be available to free and Pro users alike.
- **FR-011**: The feature MUST NOT add model calls: a rewrite stays one call, or two when the
  number-or-name check asks for its single retry.
- **FR-012**: For scripts without capital letters, the name check and name note MUST be
  skipped; chips and the number check still run.
- **FR-013**: Rewrites with no facts and no voice profile MUST work exactly as today apart
  from the chips, the name check and the name note.

### Key Entities

- **Source**: one thing the author supplied for this rewrite: the original post, one answer
  (with its question), or one saved fact (with its saved date). Nothing else is a source.
- **Sentence attribution**: one sentence of the delivered rewrite, with up to two sources,
  or marked unsourced, or marked as a linking sentence with no details.
- **Flagged claim**: a number or name in the rewrite found in no source. Listed under
  "check these".
- **Named entity**: a person, company, client or product name found in the rewrite, sourced
  or not; the list behind the "OK to publish?" note.

## Constraints

**MUST**
- Trace only to what the author supplied; flag rather than hide anything untraceable.
- Work the same with and without a voice profile, and with and without saved facts.
- Keep Post and Copy one tap away, never behind the name note.

**MUST NOT**
- Ask the model which source a sentence came from, or add a model call.
- Store anything new, on the server or in the browser.
- Gate chips, red marks or the name note behind Pro.
- Remove or rewrite a flagged sentence on the author's behalf.

**Out of Scope**
- Re-checking sources live while the author edits the rewrite.
- Chips on the X and Threads versions (their numbers and names are still checked).
- Detecting claims that are invented without a number or name in them beyond the
  shared-details test (for example a reworded opinion).
- Asking the author to confirm each name, or remembering which names were OK'd.
- Non-English name detection.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a fixture set of at least 12 rewrites with known sources, 100% of invented
  names and numbers are flagged, and 100% of sentences that carry one are marked red.
- **SC-002**: On the same fixtures, 0 sentences copied or reworded from a source are marked
  red.
- **SC-003**: On the same fixtures, at least 90% of sourced sentences carry the correct
  source chip.
- **SC-004**: The result shows chips with no noticeable delay over today's result (under a
  tenth of a second added for a post at the length limit).
- **SC-005**: Model calls per rewrite are unchanged: 1, or 2 with the retry.
- **SC-006**: For 100% of fixture post/rewrite pairs, the before and after scores equal the
  roast's scores for the same texts.
- **SC-007**: An author can tell which sentences to check in under 10 seconds for a typical
  post (6–10 sentences), at 1440 and 390 wide.

## Assumptions

- A "name" is a capitalised word or run of capitalised words that isn't a common word in
  that position; this works for English and other Latin-script text and is a heuristic, not
  a full name recogniser. Misses lean toward flagging (the author checks), not silence.
- The saved date for a fact is known in the browser, where the vault lives; the rewrite
  request does not need to carry it.
- "Sentence" follows the post's own punctuation and line breaks.
- The sources list for this check matches the one the number check already uses (post,
  answers, saved facts sent with the request).
- The "check these" list keeps its place and look; names join numbers in it.

## Resolved Questions

1. **Who sees chips, red marks and the name note?** Founder, 2026-12-06: everyone, free and
   Pro. See FR-010.
2. **How are sources worked out?** Decided in this spec: by comparing words, numbers and
   names in code, never by the model labelling its own work (constitution V: a model's
   claim about itself isn't proof). See FR-002.
