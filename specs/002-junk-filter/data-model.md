# Data Model: Junk Filter

**Feature**: [spec.md](./spec.md) · Nothing is stored. These are in-memory types only.

## Verdict

The gate's answer for one paste (spec Key Entities, FR-002).

| Variant | Fields | Meaning |
|---|---|---|
| `post` | `kind: "post"` | Score, questions and rewrite run as today. |
| `not-english` | `kind: "not-english"` | No score; questions and rewrite run (FR-008). |
| `refused` | `kind: "refused"`, `reason: RefusalReason` | Nothing runs; one message (FR-005–FR-007). |

Rules: one verdict per text; the same text always gives the same verdict (FR-003); no field
holds the text itself (FR-011).

## RefusalReason

Closed set: `gibberish` · `repetition` · `no-words` · `bare-link` · `code` · `abuse`.
Each reason has exactly one message in the gate copy (FR-009). Adding a reason later means
adding one rule, one copy entry and its fixtures: nothing else changes.

## GateRules (data)

The thresholds from research R2, as one read-only object so they can be tuned without
touching logic:

| Field | First value |
|---|---|
| `minLetterShare` | 0.30 |
| `maxDistinctLetters` | 3 |
| `repeatMinTokens` / `repeatTopTokenShare` | 5 / 0.50 |
| `linkMinWords` | 5 |
| `codeMinLines` / `codeLineShare` | 3 / 0.50 |
| `minLatinShare` | 0.50 |
| `gibberishMaxCommonShare` / `gibberishMaxPronounceableShare` | 0.05 / 0.50 |
| `keyRunMinLetters` | 3 |
| `abuseMinHits` | 3 |

## GateWords (data)

| Field | Content |
|---|---|
| `common` | short English function words ∪ `VOICE_STOPWORDS` (research R3) |
| `insults` | short list of insults and slurs (lower case, whole words) |
| `targets` | words that aim a phrase at the reader or a group ("you", "you're", "u", "y'all", "everyone", "people", "all") |
| `keyRows` | the three letter rows of a QWERTY keyboard |

## Fixture

A text file whose first line is `# Expect: <post | not-english | gibberish | repetition |
no-words | bare-link | code | abuse>` and whose remaining lines are the input, byte for byte.
