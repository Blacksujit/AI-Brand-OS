# Research: Source per Sentence

**Feature**: `003-source-per-sentence` | **Date**: 2026-12-07 | **Plan**: [plan.md](./plan.md)

The spec has no `NEEDS CLARIFICATION` left. The items below settle how sentences, words, numbers
and names are compared, from the existing code (`lib/fix/core.ts`, `lib/vault/select.ts`,
`lib/gate`) and the spec's edge cases. Thresholds marked **start value** are tuned on the fixture
set (R6) during implementation; the success criteria, not the start values, are the bar.

## R1. What a sentence is

- **Decision**: `splitSentences(text)` splits after `.`, `!` or `?` followed by whitespace, and at
  every line break, then trims and drops empty pieces. This is the existing private `sentences()`
  in `lib/fix/core.ts`, moved to `lib/sources/text.ts` and reused by both.
- **Rationale**: the spec says a sentence follows the post's own punctuation and line breaks, and
  a bullet or one-line item counts as a sentence. Reusing the helper means the question builder
  and the chips agree on what a sentence is.
- **Alternatives considered**: `Intl.Segmenter("en", { granularity: "sentence" })` handles "e.g."
  and "Dr." better, but its output differs between Node and browsers' ICU versions, and it
  doesn't split at line breaks. Abbreviation splits only make an extra short row, which is then a
  linking sentence or carries its neighbour's details. Accepted.

## R2. Details: content words, numbers, names

- **Decision**: a sentence's *details* are the union of:
  - **content words**: lowercased letter runs (`\p{L}` with inner `'` or `-`) of 4+ letters, not
    in `VOICE_STOPWORDS`, with a light stem: drop a final `'s`; then `ies` → `y`, or drop `ing`,
    `ed`, `es` or `s` when at least 3 letters remain (no `s` after `s`, `u`, `i`: "process",
    "status"); undouble a consonant left by `ing`/`ed` except l, s, f, z; then drop a silent final
    `e`. "shipped"/"ship" → `ship`; "clients" → `client`; "moved"/"move" → `mov`;
    "replies"/"reply" → `reply`.
    *Implementation note (T007)*: the first rule (4 letters, no `e` or `ies` step) gave "moved"
    and "move" different keys, so a reworded sentence lost support; changed before attribution.
  - **numbers**: `numberKey` of each `numbersIn` token (existing rule: thousands commas and `%`
    ignored, list markers skipped).
  - **names**: `nameKey` of each name (R4).
- **Rationale**: the same 4-letter cut and stopword list already pick facts for a post
  (`selectFacts`, spec 001 FR-006), so "shares words with" means one thing across the product.
  Stemming catches the reworded-not-copied case (US2 #2) without a dictionary.
- **Alternatives considered**: embeddings or a model call (forbidden: FR-002, FR-011, zero paid
  tools); a full Porter stemmer (more code for little gain on 6–10 sentence posts); 3-letter
  words (pulls in "the", "and", "was"-class words the stoplist doesn't cover).

## R3. Attributing a sentence

- **Decision**: `attributeSentences(rewrite, sources, lexicon)` returns one
  `SentenceAttribution` per sentence:
  1. `claims` = the sentence's numbers and names. `unsourced` = claims found in no source
     (numbers by key across all sources, names by R4).
  2. `support(src)` = share of the sentence's details also among `src`'s details.
  3. **linking**: no claims and fewer than **3** details (start value) → `status: "linking"`,
     no sources. ("Here's what happened." has one detail: `happen`.)
  4. **unsourced**: `unsourced` non-empty, or the best support is below **0.4** (start value)
     → `status: "unsourced"`. `sources` still lists up to two best sources with support > 0,
     for the hover text (spec edge case "a number or name inside a sentence otherwise taken from
     a source").
  5. **sourced** otherwise. First source = highest support; ties go answer, then fact, then post
     (plan conflict note 4), then lower index. A second source is added only if it covers at
     least one detail the first doesn't and the two together cover more than the first alone
     (US1 #4). Never more than two.
- **Rationale**: claims decide red outright, because an invented number or name is the thing the
  author most needs to see (SC-001). Overlap decides the rest, which is the "shares too few
  details with every source" clause of FR-003. 0.4 means a 10-detail sentence must reuse 4 of
  them. It is a guess until the fixtures (R6) measure it; the real rewrites among them decide
  the final value.
- **Alternatives considered**: requiring every content word to come from a source (marks almost
  every rewritten sentence red, failing SC-002); ranking by absolute shared-word count (long
  sources like the post win every tie, so answer chips would rarely show).

## R4. What a name is (FR-006, FR-012)

- **Decision**: `namesIn(text, lexicon)`:
  - Skip entirely (return `[]`) when `hasCasedScript(text)` is false: fewer than half of its
    letters are upper- or lowercase letters (`\p{Lu}`/`\p{Ll}`). Hindi, Chinese, Arabic and similar
    scripts skip; Latin, Cyrillic and Greek are checked.
  - Per sentence, tokens are split on whitespace; surrounding punctuation is stripped and a final
    `'s`/`’s` removed.
  - A token is a name candidate when it starts with an uppercase letter.
  - Not a name: `I`; days and months; acronyms in the list (AI, CEO, CTO, B2B, SaaS, API, KPI,
    ROI, MVP, HR, PM, UX, UI, OK, US, UK, EU, …); platforms in the list (LinkedIn, X, Twitter,
    Threads, Instagram, Facebook, YouTube, TikTok, Google, Slack, Notion, GitHub, ChatGPT, …);
    and, when it is the first word of a sentence or follows `:`, a quote mark or a bullet, any
    word whose lowercase form is a common word (`GATE_FUNCTION_WORDS`, `VOICE_STOPWORDS` and a
    sentence-start list: "Here", "Today", "Last", "Most", …).
  - Consecutive candidates join into one name ("Ana Lopez"). The result is deduped by `nameKey`
    (lowercase, possessive and punctuation stripped), in order of first appearance, as written.
- **Sourced name**: every word of the name appears as a whole word, case-insensitively, in at
  least one source. "Ana Lopez" against a source that only says "Ana" flags "Ana Lopez". "Anna"
  against "Ana" is flagged (spec edge case).
- **Rationale**: capitalisation is the only free signal that needs no model. The spec accepts a
  heuristic and asks misses to lean toward flagging, which an unknown capitalised word does.
- **Alternatives considered**: an NER library (new dependency, English-only models, megabytes in
  a serverless bundle); asking the model (forbidden).
- **Known limits** (documented, not fixed): a capitalised common word in the middle of a sentence
  ("our Growth team") is flagged as a name; an uncapitalised name is not found.
- **Note (2026-12-07, T016, founder approved)**: the fixtures showed any capitalised English word
  opening a sentence read as a name ("Open rates…", "Checkout completion…", "Hiring…": 7 of 12
  fixtures), and an untraced one turned a traced sentence red (SC-002). The sentence-start list
  now also holds 38,012 common English words (`lib/sources/common-words.ts`, SCOWL 2020.12.07
  levels 10–35, permissive licence kept in the file; proper names are separate lists there, so
  Meera, Ravi, Zenhaus, Brightdesk are not in it). Server-side only: the lexicon is imported by
  the API routes alone. New limit: a name that is also a common word ("Will", "Grace", "Front")
  is missed at a sentence start; mid-sentence it is still found.

## R5. Where it runs

Settled in plan ADR-001: on the server, inside `FixCoach.rewrite`, after the final draft. The
browser maps `answer` indexes to the question and `fact` indexes to the saved date, both from
what it sent.

## R6. Fixtures and scoring (SC-001..003)

- **Decision**: `lib/sources/fixtures/*.json`, at least 12 files, each:
  `{ "post", "answers": [{ "ask", "answer" }], "facts": [{ "text", "givenAt" }], "rewrite",
  "expect": { "sentences": [{ "status", "sources" }], "unsupported": [...], "names": [...] } }`.
  - Coverage: copied from post; reworded from an answer; combined post + answer; fact with a
    date; invented number; invented name; invented possessive name; name at sentence start; days,
    months, acronyms, platforms; bulleted post; voiced rewrite whose detail comes only from an
    exemplar (exemplar is not in `sources`, so it must be red); Hindi post (no names, chips from
    words).
  - Sources: at least 4 rewrites captured from real `/api/fix/rewrite` runs on :3125 (model
    output, not hand-made), the rest hand-written for the edge cases.
  - The test computes the three rates over the whole set and fails below 100% / 0 / 90%, then
    prints per-fixture mismatches so tuning R2/R3 values is a data change.
- **Rationale**: same pattern as the gate's `# Expect:` fixtures (spec 002): the success criteria
  become a failing test rather than a claim.

## R7. Speed (SC-004)

- **Decision**: a test attributes a 3,000-character rewrite against a 3,000-character post, 3
  answers of 400 characters and 12 facts of 400 characters, 50 times, and asserts the mean is
  under 10 ms. Detail sets are built once per source, so the work is sentences × sources set
  lookups.
- **Rationale**: SC-004 allows 100 ms; 10 ms leaves room for a slow serverless CPU.

## R8. Score parity (FR-008, SC-006)

- **Decision**: plan ADR-007. Both request schemas already `.trim()` the post and cap it at 3,000
  characters, and `parseRewrite` trims the rewrite and caps it at 3,000, so the roast of the
  delivered rewrite sees the same string. The test pins both facts, so a later change to either
  schema fails it.
- **Alternatives considered**: calling the roast route from the rewrite route (an extra request
  and the roast's quota), or only a live check (doesn't stop future drift).
