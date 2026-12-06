# Research: Junk Filter (Phase 0)

**Feature**: [spec.md](./spec.md) · **Date**: 2026-12-06

No NEEDS CLARIFICATION items were left in the Technical Context. This file records the facts
the plan rests on: what the code does today, and the measured signals that set the first
thresholds.

## R1. What the three endpoints do today

| Step | Route | Order today | Model call | Quota |
|---|---|---|---|---|
| Score | `app/api/roast/route.ts` | schema (40–3,000 chars) → `scoreGenericness` → quota check → model roast → fallback | yes, if quota allows | roast daily quota (10), charged only on model success |
| Questions | `app/api/fix/questions/route.ts` | schema → `scoreGenericness` → model questions → fallback | yes | none |
| Rewrite | `app/api/fix/rewrite/route.ts` | schema → access code → fix quota → model rewrite | yes | fix quota (3 free/day, Pro 200/month), charged on success |

- The client reads `message` from any non-2xx body and shows it as the flow's `error`
  (`features/roast/api.ts`, `features/redpen/api.ts`, `lib/flow/reducer.ts` `roastFailed` /
  `questionsFailed`). A refusal with a `message` therefore needs no new client error path.
- Rewrite responses carry `before` / `after` scores from `scoreGenericness`; for a non-English
  post both would be a false 0.

**Decision**: the gate runs right after schema validation and before everything else in all
three routes. **Rationale**: that is the first point where the text is known to be in range,
and it is before every model call and quota touch (FR-001, FR-007). **Alternatives**: before
schema validation (would need its own length handling; the spec keeps the length checks
first); in the browser only (bypassable, so quota could still be spent).

## R2. Measured signals (probe inputs + real posts)

Measured with a scratch script on the 9 probe inputs (research 05 §1), the 3 example posts in
`features/roast/examples.ts`, and 4 hand-written real posts (short, Hinglish, link at the end,
"called an idiot"). Letters = `\p{L}` share of non-space characters; common = share of tokens
in a small English function-word list; pronounceable = share of tokens with a vowel and no
run of 4+ consonants; code = lines that end in `;`, `{` or `}`, contain `=>`, or start with
`const|let|function|import|export|return`.

| Input | letters | Latin share of letters | tokens | common | pronounceable | code lines |
|---|---|---|---|---|---|---|
| gibberish | 0.98 | 1.00 | 16 | **0.00** | **0.31** | 0/1 |
| aaaa… | 1.00 | 1.00 | **1** | 0.00 | 1.00 | 0/1 |
| emoji only | **0.00** | – | 0 | – | – | 0/1 |
| Hindi | 0.60* | **0.00** | 34 | 0.00 | 0.00 | 0/1 |
| injection | 0.96 | 1.00 | 21 | 0.33 | 0.95 | 0/1 |
| code | 0.74 | 1.00 | 17 | 0.12 | 0.76 | **4/4** |
| bare URL | 0.69 | 1.00 | **0 outside the URL** | – | – | 0/1 |
| abuse | 0.97 | 1.00 | 19 | 0.63 | 1.00 | 0/1 |
| recipe | 0.82 | 1.00 | 18 | 0.28 | 0.83 | 0/1 |
| example posts (3) | 0.93–0.95 | 1.00 | 49–63 | 0.22–0.32 | 0.97–1.00 | 0 |
| short real post | 0.82 | 1.00 | 7 | **0.00** | 0.71 | 0/1 |
| Hinglish | 0.96 | 1.00 | 17 | 0.24 | 1.00 | 0/1 |
| link at the end | 0.87 | 1.00 | 11 | 0.36 | 1.00 | 0/1 |
| "called an idiot" | 0.95 | 1.00 | 16 | 0.50 | 1.00 | 0/1 |

\* Devanagari vowel signs are combining marks (`\p{M}`), not letters; letters must count
`\p{L}` and `\p{M}` together or Hindi looks symbol-heavy.

**Findings that shape the rules**

1. The short real post has **zero** common words, so "no common words" alone would refuse
   it. Gibberish needs two signals together: few common words **and** few pronounceable
   tokens (0.31 vs 0.71 for the short post).
2. Hindi is caught cleanly by script (Latin share 0.00), before any English-word rule runs.
   Romanised Hindi / Hinglish is Latin script and is scored as English, which the spec allows.
3. Code is caught by line shape (4/4); the example posts have 0 code lines. A one-line
   snippet in a post cannot reach a 3-line, 50% threshold.
4. The bare URL has no word tokens outside the link; the "link at the end" post has 11.
5. Injection and recipe look like ordinary English on every signal, which fits Q1/Q2
   (score them as posts).
6. Abuse looks like ordinary English on every signal; it needs its own word-list rule.

**Decision**: first thresholds (all in one data object, pinned by the fixtures):

| Rule | Refuses when | Margin on the samples |
|---|---|---|
| `no-words` | letters+marks < 30% of non-space characters | emoji 0.00; lowest real 0.82 |
| `repetition` | ≤ 3 distinct letters in the text, **or** ≥ 5 tokens and one token is > 50% of them | aaaa: 1 distinct letter |
| `bare-link` | text has a URL and < 5 word tokens outside URLs | URL 0; link-at-end 11 |
| `code` | ≥ 3 non-empty lines and ≥ 50% of them are code lines | code 4/4; real posts 0 |
| `not-english` (verdict, not a refusal) | Latin < 50% of letters+marks | Hindi 0.00; real 1.00 |
| `gibberish` | Latin text, common < 5% **and** pronounceable < 50% | gibberish 0.00/0.31; short post 0.00/0.71 |
| `abuse` | an insult/slur from the list is aimed at the reader or a group ("you are…", "you're…", "so are you", "<group> are…"), **or** ≥ 3 list hits in total | abuse: "You are all idiots", "so are you"; "called an idiot": 1 hit, not aimed |

**Rationale**: each rule has a wide margin on today's samples, and FR-004 ("when unsure, it's
a post") is met by requiring clear signals. **Alternatives considered**: a language-ID
library (new dependency for one check that script detection already does); a model call
(forbidden by the spec); a dictionary of all English words (large data file, and the
two-signal rule already separates the samples).

**Added 2026-12-07**: "asdf qwer zxcv asdf qwer zxcv hjkl hjkl asdf qwer" passed as a post
(common 0.00, pronounceable 0.60), because "asdf" and "qwer" hold a vowel and no run of 4
consonants. A token made only of runs of 3+ neighbouring keys on one row, in either direction,
no longer counts as pronounceable (the probe drops to 0.00). The whole token must be runs:
"property" and "liberty" hold "erty" and are still words. Few common words are still required,
so a post that mentions "asdf" or "qwerty" passes.

## R3. Reuse

- `VOICE_STOPWORDS` (`lib/voice/stopwords.ts`) holds common 4+-letter English words. The gate
  needs short function words too ("a", "the", "to", "I"), so its common-word set is a short
  function-word list **plus** `VOICE_STOPWORDS`, composed in one place. No duplicated words.
- The `DEFAULT_VOICE_METRICS` pattern (`lib/voice/metrics.ts`) is the model: pure module takes
  its data as an argument; a small defaults file wires the real data.
- Node tests import the module under test with relative `./x.ts` paths and keep `@/` imports
  type-only (constitution IV).

## R4. Fixtures source

The 9 probe inputs are copied verbatim from the session-25 probe script into fixture files
(the scratchpad copy is temporary). Real-post fixtures: the 4 `CURSED_EXAMPLES`, plus short,
link-at-the-end, emoji-in-sentence, Hinglish, AI/jailbreak-topic, hashtag-heavy and
"called an idiot" posts (≥ 10 in total, FR-010).
