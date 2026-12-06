# Feature Specification: Monday Brief

**Feature Branch**: `004-monday-brief`

**Created**: 2026-12-07

**Status**: Approved. Spec, plan and tasks approval delegated by the founder for the 2026-12-07
night run; not yet read by the founder.

**Input**: Roadmap 06, 12-09: "004 Monday brief (Pro): 3 questions → 1 post in the user's voice".
Spec 05 §2.2, §3.7, §4; research 05 #9 (has only an idea, nothing written) and #14 (gets the same
three questions every week).

## Purpose

"Fix it" needs a draft. Many weeks the consultant has none, only something that happened. The
Monday brief starts from that: three questions about their week, answered in a line or two each,
become one post that uses only what they said, in the voice they saved.

The name is a habit, not a schedule. Nothing is sent, and nothing runs by itself: the page works
on any day, and the copy says so.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Three answers become one post (Priority: P1)

A Pro user opens the brief, answers the questions and gets one LinkedIn post, with the X and
Threads versions Pro includes, a source per sentence and the red-pen score.

**Independent Test**: With a valid code, answer three questions about one client story. One post
comes back, and every number and name in it is in the answers.

1. **Given** a valid code and enough to write from, **When** they ask for the post, **Then** one
   editable post shows with Post, Copy, sentence sources, score, and X and Threads versions.
2. **Given** a saved voice profile, **Then** the post is written in it and the result says so.
3. **Given** saved facts, **Then** ones that match the story may be used and show the chip "from
   your facts, <date>".
4. **Given** a number or name in no answer or saved fact, **Then** the draft is retried once, and
   what survives is flagged exactly as in spec 003. Example posts are never sources.
5. **Given** a result, **When** they tap "Save my answers", **Then** the answers join the vault.

### User Story 2 - Pro is enforced on the server (Priority: P1)

**Independent Test**: Call the API with no code, a wrong code and an expired code. Each gets 402
and no model call is made.

1. **Given** no code, **When** they ask for the post, **Then** the Pro panel opens with a code
   field, and their answers stay. It never opens on arrival, and the page says up front that
   the brief is part of Pro.
2. **Given** they enter a valid code there, **Then** the post is written without retyping.
3. **Given** a wrong or expired code, **Then** the message says which.

### User Story 3 - Different questions next time (Priority: P2)

**Independent Test**: Save the answers, start another brief: all three questions differ.

1. **Given** saved answers to a question, **Then** a question of the same kind that has not been
   answered comes first; once all have been, the one answered longest ago.
2. **Given** the questions are on screen, **Then** saving answers does not change them.

### Edge Cases

| Case | What happens |
|---|---|
| No voice profile | The post is written plainly. The page says so before they spend a fix, and offers the voice sheet. |
| Thin answers (under 25 words in total) | The button waits and says about how many more words are needed. The server refuses with 422 and makes no model call. |
| A skipped question | Fine, as long as the others hold enough. |
| Junk or abuse | The spec 002 filter runs on the answers together: 422, no model call, no charge. |
| Not English | The post is written in their language; no score shows. |
| Model fails twice, or no key | 503, "it didn't count", answers stay, nothing charged. |
| Quota used up | 402 before any model call; the message says the code is used up. |
| Browser storage blocked | The brief works; saving says "kept for this visit only", as in spec 001. |

## Requirements *(mandatory)*

- **FR-001**: The page MUST ask exactly three questions: what happened, the detail that proves it,
  and what the author makes of it.
- **FR-002**: Questions MUST be chosen without a model call, preferring ones the vault has no
  answer to (US3).
- **FR-003**: The post MUST use only the answers and saved facts. Numbers and names in neither
  MUST cause one retry and then be flagged. Voice examples and the questions are not sources.
- **FR-004**: The server MUST refuse a request without a valid code before any model call.
- **FR-005**: One post MUST cost one fix from the same allowance as "Fix it", charged only after
  the post exists. The page MUST say so.
- **FR-006**: The server MUST refuse junk, abuse and thin answers before any model call.
- **FR-007**: At most two model calls per post.
- **FR-008**: Copy MUST NOT say or imply that anything is sent, scheduled or automatic, and MUST
  say where the answers go (Google's Gemini), as the home page does.
- **FR-009**: The free roast-to-rewrite flow MUST behave as before, prompts included.
- **FR-010**: Wording that adds a cause, a moment or a degree ("because", "right when", "only") the
  author never used MUST use the same single retry. It is a nudge, not a flag: the word lists are
  too blunt to accuse a sentence with. The result MUST tell the author to read it through.
- **MUST NOT**: scheduler, email, accounts, database, new dependency or paid service.

## Success Criteria

- **SC-001**: With a mocked model that invents a name and a number, both are flagged.
- **SC-002**: No refused or failed request changes the remaining count.
- **SC-003**: In at least three real-model runs with different answers, a critical reader finds no
  invented event, reason or result, and no stock opener or closer.
- **SC-004**: The whole page works at 1440 and 390 wide with no overflow or console errors.

## Out of scope

Reminders (Track B), "Your week" as the home page for returning users, model-written questions,
a post log and repeated-story check, direct posting.

## Assumptions made for the founder

1. A brief uses the 200 fixes a month; there is no separate allowance.
2. The brief lives at `/brief` with a header link. The home page stays only the flow (DESIGN.md).
3. Free users can read the questions and type before the Pro panel opens; there is no free trial
   brief.
