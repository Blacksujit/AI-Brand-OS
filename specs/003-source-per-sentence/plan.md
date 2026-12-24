# Implementation Plan: Source per Sentence

**Branch**: `003-source-per-sentence` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-source-per-sentence/spec.md`

## Summary

After every rewrite, each sentence of the new post is traced to what the author supplied (the
post, an answer, a saved fact) by comparing words, numbers and names in code. Invented names
join invented numbers in the single retry and in "check these". A note near Post lists the
names the post contains.

- **Pure core** (`lib/sources`): splits sentences, finds numbers, names and content words,
  attributes each sentence to at most two sources, and lists unsourced names. Word lists are
  injected.
- **Coach**: builds labelled sources, adds names to the retry check, and returns the sentence
  attributions and the names with the rewrite.
- **Route**: returns `sentences` and `names` in the response. Before and after scores come from
  one shared scoring function that the roast also uses.
- **UI** (`features/sources`): a sentence list with source chips and red marks under the editable
  post, the "OK to publish?" note above the post buttons, and a line once the author edits.

No new dependency, no storage, no model call. Free for everyone.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24, Next.js app router (existing)

**Primary Dependencies**: none new

**Storage**: none (spec MUST NOT). The fact dates the chips show come from the vault the browser
already holds.

**Testing**: `node --test` on pure modules (`npm test`), at least 12 attribution fixtures scored
against SC-001..003, `tsc`, `next lint`, Playwright on the deploy preview at 1440 and 390 wide

**Target Platform**: Netlify (Next.js server routes) + evergreen browsers incl. mobile Safari

**Project Type**: web application (`frontend/` holds UI and API routes)

**Performance Goals**: attribution of a 3,000-character rewrite against a post, 3 answers and 12
facts in under 10 ms on the server (SC-004 allows 100 ms). The timing test checks SC-004 on the
fastest of 10 batches: under the parallel test runner a 10 ms budget measured the machine, not the
code (2026-12-21).

**Constraints**:
- zero paid tools; no extra model call (FR-011)
- voice example posts are never sources (FR-004)
- a request with no facts and no voice works as today apart from the new fields (FR-013)
- response grows by about one copy of the post text (the sentence list)

**Scale/Scope**:
- 1 new pure module (`lib/sources`, 5 files + tests + fixtures)
- coach, prompt, schema and both scoring routes change
- 1 new feature folder (`features/sources`: copy + 2 components); `RewriteResult` and
  `RedPenFlow` get wiring only

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design. Re-checked against the code after
implementation (T026, 2026-12-07): every row still holds.*

| Principle | How the plan complies | Status |
|---|---|---|
| I. Spec before code | Spec approved 2026-12-07. This plan stops for approval; tasks come next. | ✅ |
| II. Single responsibility, DI | `text.ts` tokenises, `names.ts` finds names, `attribute.ts` attributes, `defaults.ts` joins the data. The coach receives the lexicon through its constructor (ADR-003). | ✅ |
| III. Prompts are data | The names retry note lives in `lib/prompts/fix.ts`; `FIX_PROMPT_VERSION` becomes `fix-2` because the retry text changed (ADR-005). | ✅ |
| IV. Pure, tested core | `lib/sources/*` has no `window`, no `Date`, no I/O. Tests and fixtures come first. | ✅ |
| V. Honest by design | The model never labels its own sources (FR-002). What can't be traced is shown red, never hidden or removed (ADR-002, ADR-006). | ✅ strengthens |
| VI. Typed code | `SourceRef`, `SourceText`, `SentenceAttribution`, `SourceLexicon` are typed; strict `tsc`. | ✅ |
| Zero paid tools | string processing only | ✅ |
| Stateless server, bounded requests | request shape unchanged; response adds two bounded fields | ✅ |
| Free vs Pro | nothing gated (FR-010); X/Threads names are checked as their numbers are today | ✅ |
| UI copy in `copy.ts` | `features/sources/copy.ts`; `REDPEN_COPY.checkBody` updated for names | ✅ |

**Spec compliance**

| Spec item | Where it is met |
|---|---|
| FR-001 every sentence with ≤ 2 sources, question / date shown | ADR-002, ADR-006, research R3 |
| FR-002 by comparing words, numbers, names; never the model | ADR-001, ADR-002 |
| FR-003 unsourced red; linking sentences no chip, not red | research R3 (`status`) |
| FR-004 voice examples never sources | ADR-003 (sources built from post, answers, facts only) |
| FR-005 invented names: same single retry, listed with numbers | ADR-004, ADR-005 |
| FR-006 name matching rules and exclusions | research R4, `lib/sources/words.ts` |
| FR-007 name note, never blocks Post or Copy | ADR-006 `NameNote` |
| FR-008 / SC-006 scores equal the roast's | ADR-007 |
| FR-009 edited rewrite line | ADR-006 |
| FR-010 free for all | no `pro` check anywhere in this feature |
| FR-011 / SC-005 no extra model calls | attribution runs on text already returned; retry rule unchanged (ADR-004) |
| FR-012 no capitals → names skipped | research R4 (`hasCasedScript`) |
| FR-013 no facts, no voice: as today plus new fields | contracts/api.md |
| SC-001..003 fixture accuracy | research R6, `lib/sources/fixtures/` |
| SC-004 speed | timing test, research R7 |
| SC-007 find what to check in < 10 s | ADR-006 summary line + red marks, Playwright at 1440 and 390 |
| MUST NOT: model labels, new storage, Pro gate, removing flagged text | ADR-001, ADR-002, ADR-006 |

**Conflicts found**: none. Four details the spec doesn't decide are settled here and listed for
founder review:

1. **The prompt version becomes `fix-2`.** The retry instruction gains a sentence about names.
   First drafts get the same prompt as today, but a version must name the text that can be sent
   (constitution III), so every response now says `fix-2`.
2. **Chips show as a list under the editable post**, one row per sentence, not as marks inside
   the text box (a `<textarea>` can't colour parts of its text). A line above the list says how
   many sentences to check, or that every sentence was traced (US2 #3).
3. **The name note lists the names in the post as delivered** and doesn't change while the author
   edits, the same as the chips (spec: no live re-checking).
4. **When two sources share a sentence's details equally, the answer or fact wins over the
   post.** The chip then points at what the author added, which is what they most want to see
   was used.

## Architecture Decisions

### ADR-001: Attribution is computed on the server, in the coach

- **Context**:
  - The name check must run on the server: it decides whether to retry (FR-005).
  - The sources must be exactly the ones the model saw. The server may cut facts to the free 10,
    and the browser doesn't know which were cut without repeating that rule.
  - The constitution forbids duplicated logic.
- **Decision**:
  - `FixCoach.rewrite` attributes the final draft's sentences and lists its names, using the same
    labelled sources it checks numbers against, and returns both in `RewriteOutcome`.
  - The route copies them into the response as `sentences` and `names`.
  - The browser only maps a source's index to the question or fact date it already holds.
- **Alternatives considered**: computing in the browser needs no contract change, but repeats the
  free cut and the source list in a second place, and the name check would still have to exist on
  the server. Rejected.
- **Consequences**:
  - One implementation, testable without a browser and through the API (quickstart §2).
  - The response grows by the sentence list (≤ 3,000 characters of text).

### ADR-002: A pure `lib/sources` module with injected word lists

- **Context**: Constitution IV (pure core), II (single responsibility). The number check already
  has sentence and number helpers that are private to `lib/fix/core.ts`.
- **Decision**:
  - `lib/sources/text.ts`: `splitSentences`, `numbersIn`, `numberKey` (moved from
    `lib/fix/core.ts`, which now imports them) and `contentWords`.
  - `lib/sources/names.ts`: `hasCasedScript`, `namesIn`, `nameKey`, `unsupportedNames`.
  - `lib/sources/attribute.ts`: types and `attributeSentences(rewrite, sources, lexicon)`.
  - `lib/sources/words.ts`: data only (sentence-start words, days, months, acronyms, platforms).
  - `lib/sources/defaults.ts`: `SOURCE_LEXICON`, joining those lists with `VOICE_STOPWORDS` and
    `GATE_FUNCTION_WORDS`. The only file that imports the data.
- **Consequences**:
  - Every attribution and name scenario is a millisecond unit test.
  - `unsupportedNumbers` keeps its signature and behaviour; its helpers just move.
  - The word lists can grow without touching logic.

### ADR-003: Sources are labelled, and only the author's inputs are sources

- **Context**: Chips must say which answer or fact (FR-001). Voice examples must never count
  (FR-004). Today the coach builds `sources: string[]`.
- **Decision**:
  - The coach builds `SourceText[]`: `{ ref: { kind: "post" } }`, then
    `{ kind: "answer", index }` for each non-empty answer (index into the request's `answers`),
    then `{ kind: "fact", index }` for each fact used (index into the request's `facts`).
  - The number check takes `sources.map((s) => s.text)`, so it sees exactly today's list.
  - Voice exemplars are not passed to any check.
  - `FixCoach` takes `SourceLexicon` as a second constructor argument; the route passes
    `SOURCE_LEXICON`.
- **Consequences**: indexes stay valid after the free cut, because the server keeps the first 10
  facts in request order.

### ADR-004: Names join numbers in the existing single retry

- **Context**: FR-005 and FR-011: an invented name triggers the same one retry, and no new call.
- **Decision**:
  - `RewriteProblems` gains `names: string[]`; `NO_REWRITE_PROBLEMS` is
    `{ numbers: [], names: [] }`.
  - `problemsIn` adds `unsupportedNames(allText(draft), sources, lexicon)`: main post plus X and
    Threads versions, as for numbers (US3 #5).
  - The retry rule is unchanged: at most one retry, and a failed first draft uses it up.
  - `unsupported` in the outcome becomes numbers then names, deduped.
- **Consequences**: a draft with an invented name now costs a second call where today it didn't.
  That is the call the spec asks for, inside today's two-call cap.

### ADR-005: The names retry note is prompt data, under `fix-2`

- **Context**: Constitution III: prompt text lives in `lib/prompts` and is versioned.
- **Decision**:
  - `retryNotes` adds: `It named people or companies the author never mentioned: <names>. Remove
    them or use only names from the author's post, answers and facts.`
  - `FIX_PROMPT_VERSION = "fix-2"`. `rewritePromptVersion` composes as before
    (`fix-2+voice-1+vault-1`).
- **Consequences**: four version assertions in `fix.test.ts` change. First-draft prompts are
  byte-identical to today; the note only appears on a retry.

### ADR-006: UI is two components in `features/sources`, composed by `RewriteResult`

- **Context**: FR-001, FR-003, FR-007, FR-009, SC-007. The rewrite sits in an editable
  `<textarea>`. Post and Copy must stay one tap away.
- **Decision**:
  - `features/sources/components/SentenceSources.tsx` renders under the text box:
    - a summary line: "N sentences to check" or "Every sentence was traced to your words."
    - one row per sentence: the sentence text, then its chips ("from your post", "from your
      answer", "from your facts, 3 Dec"), or a red "unsourced: check this" mark with any
      unsourced numbers or names underlined. Linking sentences show plain, no chip.
    - an answer chip is a `<details>`: tapping or pressing Enter shows "You were asked: …"; the
      `title` attribute shows it on hover.
    - when `text !== result.post`, the line "Sources show the rewrite as written; your edits
      aren't checked."
  - `features/sources/components/NameNote.tsx` renders directly above `PostActions` when
    `names.length > 0`: "Contains a name: Ana, Brightdesk. OK to publish?" It is plain text,
    not a dialog; `PostActions` is unchanged.
  - Copy, including the chip label function, goes in `features/sources/copy.ts`.
    `REDPEN_COPY.checkBody` changes to "We couldn't find these numbers or names in your post,
    answers or saved facts. Fix or remove them before posting."
  - `RedPenFlow` keeps the `Fact[]` it sent with the last rewrite (as it keeps
    `rewriteAnswers`) and passes answers and facts to `RewriteResult`.
- **Consequences**:
  - The flow reducer doesn't change.
  - Nothing is removed or rewritten for the author (MUST NOT).
  - X and Threads versions get no chips (out of scope); their names are still in "check these".

### ADR-007: One scoring function for the roast and the rewrite

- **Context**: FR-008: before and after must equal the roast's score. Today both routes call
  `scoreGenericness(text, AI_CLICHE_LEXICON)` on schema-trimmed text, so they match by
  coincidence of two call sites.
- **Decision**:
  - `lib/roast/score.ts` exports `slopReport(post)` (the lexicon composed once). The roast route
    uses its report; the rewrite route uses `.score` for before and after.
  - A test parses fixture posts with leading and trailing whitespace through both request schemas
    and asserts the same score; another asserts `after` is scored on the exact `post` returned.
- **Consequences**: the two numbers can't drift through a lexicon or trimming change in one route.

## Project Structure

### Documentation (this feature)

```text
specs/003-source-per-sentence/
├── spec.md
├── plan.md                 # this file
├── research.md             # Phase 0
├── data-model.md           # Phase 1
├── quickstart.md           # Phase 1
├── contracts/api.md        # Phase 1: rewrite response change
├── checklists/requirements.md
└── tasks.md                # Phase 3 (/speckit-tasks, not created here)
```

### Source Code

```text
frontend/
├── lib/sources/
│   ├── text.ts             # NEW splitSentences, numbersIn, numberKey (moved), contentWords
│   ├── names.ts            # NEW hasCasedScript, namesIn, nameKey, unsupportedNames
│   ├── attribute.ts        # NEW types, attributeSentences
│   ├── words.ts            # NEW data: sentence-start words, days, months, acronyms, platforms
│   ├── defaults.ts         # NEW SOURCE_LEXICON
│   ├── sources.test.ts     # NEW unit + fixture scoring (SC-001..004)
│   └── fixtures/*.json     # NEW ≥ 12 post/answers/facts/rewrite cases with expected results
├── lib/fix/core.ts         # imports helpers from lib/sources/text; unsupportedNumbers unchanged
├── lib/fix/coach.ts        # labelled sources, names in problemsIn, sentences + names in outcome
├── lib/fix/fix.test.ts     # names retry, outcome fields, fix-2
├── lib/prompts/fix.ts      # RewriteProblems.names, names retry note, fix-2
├── lib/fix/schema.ts       # FixRewriteResponse.sentences, .names
├── lib/roast/score.ts      # NEW slopReport
├── lib/roast/roast.test.ts # score parity
├── app/api/roast/route.ts         # uses slopReport
├── app/api/fix/rewrite/route.ts   # slopReport; SOURCE_LEXICON into FixCoach; new fields
├── features/sources/
│   ├── copy.ts                     # NEW
│   └── components/
│       ├── SentenceSources.tsx     # NEW
│       └── NameNote.tsx            # NEW
├── features/redpen/components/RewriteResult.tsx  # renders both, edited line
├── features/redpen/components/RedPenFlow.tsx     # keeps sent facts; passes answers + facts
├── features/redpen/copy.ts         # checkBody mentions names
└── package.json            # add lib/sources/sources.test.ts to `test`
```

**Structure Decision**: this stays in the existing single `frontend/` web app.
- `lib/sources` is a new pure module beside `lib/vault`, `lib/voice` and `lib/gate`, with the
  same `defaults.ts` composition pattern as `lib/gate`.
- `features/sources` mirrors `features/vault`.
- The rewrite route remains the only composition root on the server.

## Complexity Tracking

No constitution violations to justify.
