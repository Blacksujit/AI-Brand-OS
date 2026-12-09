# Feature Specification: A Model Reads The Post (Judge + Honest Fallback + Eval Set)

**Feature Branch**: `015-model-judge`
**Created**: 2026-12-09
**Status**: Draft. Waiting for the founder. The eval set (US3) is built first; it decides whether the judge ships.
**Input**: Founder 12-09: the system runs on rule-based checks and is not production-grade for real users.
Moat note: memory `moat-intelligence-layer`.

## Purpose

Today the score is a word lexicon plus a list of common sayings (`lib/roast/score.ts`). It only finds
patterns we listed. A real LinkedIn post by the founder scored 10 with one hit, `#1` counted as a hashtag,
and the roast shown was a canned template, not model output, with nothing telling the user. That is not
something a paying user should rely on.

This feature moves the judgement to a model that reads the post and quotes the spans it objects to.
The rules stay as a fast pre-check and a safety net. The product stops pretending when the model is down.
A labelled eval set measures whether any of this is better than the rules.

## User Scenarios & Testing

### User Story 1 - The score is a reading, not a word count (P1)
**Independent Test**: Run 10 posts that are generic but use none of the listed phrases. The rule score
stays low; the judge flags them with quoted spans.
1. **Given** a post, **When** it is scored, **Then** a model returns a score and a list of spans, each a
   verbatim quote from the post with a one-line reason.
2. **Given** a span that is not found verbatim in the post, **Then** it is dropped (no invented quotes).
3. **Given** the model's spans, **Then** the red-pen markup uses them; the rule hits are merged in and
   shown as "common phrase" so the user can tell the two apart.
4. **Given** a numeric tag like `#1` or `#2024`, **Then** it does not count as a hashtag.

### User Story 2 - When the model is down, we say so (P1)
**Independent Test**: Stop the model (bad key). The screen shows the rule score labelled as a quick
check, and no fake roast.
1. **Given** a model failure or timeout after the backup was tried, **Then** the response says
   `source: "rules-only"` and the screen shows "Quick check only. The editor is busy." with a retry.
2. **Given** that state, **Then** no canned roast line is shown as if it were a reading, and the
   failure does not use up the user's quota (it is given back).
3. **Given** the failure, **Then** the reason is logged with route, model and error class, never the post text.

### User Story 3 - We can measure it (P1, built first)
**Independent Test**: `npm run eval` prints agreement, false hits and misses for the rules and for the
judge on the same posts.
1. **Given** 40 to 50 posts (founder's own plus public ones), each labelled by hand as `generic`,
   `mixed` or `specific` with the spans a reader would strike, **Then** both scorers are run on all of them.
2. **Then** the report shows, per scorer: label agreement, spans found vs. labelled (precision/recall),
   and the posts it got wrong.
3. **Given** the judge, **Then** it must run 3 times per post at a fixed temperature and the report
   shows how often the label changed between runs.

## Edge cases
- Model returns invalid JSON or no spans: treated as failure (US2), not as "clean".
- Post is not English: existing gate still answers "reads English only"; no model call.
- Very long post: capped at the existing input limit before the model call.
- Emoji, hashtags, URLs in spans: matched verbatim; offsets computed after normalising whitespace only.
- Model flags something the user's vault says is true: vault facts are not struck as "generic".

## Requirements
- **FR-001** The model prompt is stored in `lib/prompts/judge.ts`, never inline.
- **FR-002** Every span the user sees is a verbatim substring of their post (checked in code).
- **FR-003** The response says which source made the result: `ai`, or `rules-only`. The value `fallback`
  (template roast) is retired for scoring.
- **FR-004** A model failure releases the quota turn it reserved.
- **FR-005** The judge goes behind the existing `LlmClient` interface with the Gemini then Groq backup
  already used for questions; no new vendor, no paid tool.
- **FR-006** The eval set lives in `eval/` as plain JSON, contains only posts the founder owns or that
  are public, and the runner never sends a post anywhere except to the model under test.
- **FR-007** No technical or vendor wording on the screen (memory `no-tech-copy-in-ui`).

## Success criteria (decided by the eval set, before any UI work)
- The judge matches the hand label at least 15 points more often than the rules, with the same set.
- Judge label flips between its 3 runs on at most 1 post in 10.
- If it does not meet both, the judge does not ship, and we fix the lexicon and the `#1` bug instead.

## Out of scope
Learning from edits (013), voice, vault, share card, quota storage across instances (separate check,
see Risks).

## Risks / not yet checked
- Quota store is in-memory per route (`accessCodes: new Map()`); behaviour across restarts and several
  instances is unverified.
- A model reading adds cost and latency to every score; the live score while typing must stay rule-based.
- 40 to 50 posts is small; the numbers are a signal, not proof.
- Why the 12-09 test roast fell back (key, quota or timeout) is not yet diagnosed.
