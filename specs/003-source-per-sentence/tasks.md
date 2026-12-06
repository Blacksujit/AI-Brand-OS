---
description: "Task list for Source per Sentence (spec 003)"
---

# Tasks: Source per Sentence

**Input**: `specs/003-source-per-sentence/`: spec.md, plan.md (ADR-001…007), research.md (R1–R8),
data-model.md, contracts/api.md, quickstart.md

**Tests**: required. Constitution IV says core changes come with tests that fail before the
code and pass after. Each test task is written first and must fail first.

**Format**: `- [ ] T### [P?] [US?] What, in which file`, then **AC** (acceptance criteria tied
to the spec). `[P]` means the task can run in parallel: a different file, and no unfinished
dependency.

All paths are under `frontend/` unless they start with `specs/`. Every task must pass three
gates: `NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit` clean, `npm run lint` clean and
`npm test` green. Tests run as `node --import ./test/alias.mjs --test <file>`.

---

## Phase 1: Setup

- [x] T001 Create branch `003-source-per-sentence` from main 95d6ac7 and commit the spec and plan
  docs under `specs/003-source-per-sentence/`
  **AC**: on the branch; spec 0496fb7 and plan 5f927de committed.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the shared text helpers, the types, the word lists and the name finder. After this
phase nothing behaves differently, but every story has the pieces it builds on.

- [x] T002 Write `lib/sources/sources.test.ts` for `lib/sources/text.ts` and add the file to the
  `test` script in `package.json`
  - `splitSentences`: splits after `.!?` + space and at line breaks; bullets are one sentence
    each; empty pieces dropped (research R1).
  - `numbersIn` / `numberKey`: same cases `unsupportedNumbers` relies on today (commas, `%`,
    list markers skipped).
  - `contentWords(text, stopwords)`: 4+ letters, stopwords out, light stem: "shipped"/"ship"
    and "clients"/"client" give the same key; "Ana's" gives `ana` (research R2).

  **AC**: fails first (missing module).
- [x] T003 Implement `lib/sources/text.ts`; move `sentences` (as `splitSentences`), `numbersIn`
  and `numberKey` out of `lib/fix/core.ts`, which now imports them from `@/lib/sources/text`
  **AC**: T002 passes; `lib/fix/fix.test.ts` passes unchanged (`unsupportedNumbers` and
  `fallbackQuestions` behave as before); no copy of the moved helpers remains in `core.ts`.
- [x] T004 [P] Define the types in `lib/sources/attribute.ts` (data-model.md `SourceRef`,
  `SourceText`, `SentenceStatus`, `SentenceAttribution`, `SourceLexicon`), the data lists in
  `lib/sources/words.ts` (sentence-start words, days, months, acronyms, platforms per research
  R4) and `SOURCE_LEXICON` in `lib/sources/defaults.ts` (joins words.ts with `VOICE_STOPWORDS`
  and `GATE_FUNCTION_WORDS`; thresholds `linkingDetails: 3`, `minSupport: 0.4`)
  **AC**: `attribute.ts` and `words.ts` use only `import type` from `@/`; `defaults.ts` is the
  only file importing the data; tsc clean.
- [x] T005 Add name tests to `lib/sources/sources.test.ts` for `hasCasedScript`, `namesIn`,
  `nameKey` and `unsupportedNames(text, sources, lexicon)`
  - "Ana's" in the rewrite matches "Ana" in a source; "ana" in a source counts (US3 #3).
  - "I", "Monday", "December", "AI", "CEO", "LinkedIn", sentence-initial "Today" and "Here" are
    not names; sentence-initial "Brightdesk" is (US3 #4, spec edge case).
  - "Ana Lopez" is one name; against a source with only "Ana" it is unsupported.
  - "Anna" against "Ana" is unsupported (spec edge case).
  - Names are deduped by key, first appearance first, as written.
  - Hindi text: `hasCasedScript` false and `namesIn` returns `[]` (FR-012).

  **AC**: fails first.
- [x] T006 Implement `lib/sources/names.ts` per research R4
  **AC**: T005 passes; lexicon is a parameter, no data imported.

**Checkpoint**: foundation ready; `npm test` green, no behaviour change.

---

## Phase 3: User Story 1: See where each sentence came from (P1) 🎯 MVP

**Goal**: every sentence of the rewrite is shown with the source it came from.

**Independent test**: roast, answer two questions, rewrite. Every sentence shows with a chip
that names a source holding its details (quickstart §3.1–3.2).

- [x] T007 [US1] Add attribution tests to `lib/sources/sources.test.ts`
  - A sentence reusing an answer's details → `sourced`, `{ kind: "answer", index }` (US1 #1).
  - A sentence keeping the post's details → `sourced`, `{ kind: "post" }` (US1 #2).
  - A sentence using fact 2 → `{ kind: "fact", index: 2 }` (US1 #3).
  - A sentence combining post and answer → both sources, never more than two (US1 #4).
  - "Here's what happened." → `linking`, no sources (US1 #5).
  - Equal support from post and answer → the answer first (plan conflict note 4).
  - The invariants of data-model.md `SentenceAttribution.sources` and `.status` hold for every
    result; sentence texts are in rewrite order.

  **AC**: fails first.
- [x] T008 [US1] Implement `attributeSentences(rewrite, sources, lexicon)` in
  `lib/sources/attribute.ts` per research R3 steps 2–5 (support, linking, best and second
  source); claims (step 1) come in US2, so `unsourced` stays `[]` here
  **AC**: T007 passes; detail sets are built once per source.
- [x] T009 [US1] Coach: labelled sources and attributed outcome, tests first in
  `lib/fix/fix.test.ts`, then `lib/fix/coach.ts`
  - `FixCoach` constructor takes `(llm, lexicon: SourceLexicon)` (ADR-003).
  - Sources are `SourceText[]`: post, each non-empty answer with its request index, each fact
    with its index. Voice exemplars are never sources (FR-004).
  - `unsupportedNumbers` receives `sources.map((s) => s.text)`: same list as today.
  - `RewriteOutcome.sentences` (data-model.md `RewriteOutcome.sentences`) = attribution of the
    final main post.

  **AC**: new tests fail first; existing coach tests pass with the new constructor.
- [x] T010 [US1] Add `sentences` to data-model.md `FixRewriteResponse` in `lib/fix/schema.ts`
  (type-only import) and return it from `app/api/fix/rewrite/route.ts`, constructing
  `new FixCoach(llm, SOURCE_LEXICON)`
  **AC**: contracts/api.md shape; errors carry no `sentences`; tsc clean.
- [x] T011 [P] [US1] Write `features/sources/copy.ts`: chip labels ("from your post", "from your
  answer", "from your facts, 3 Dec" with a date formatter taking `givenAt`), "You were asked:",
  summary lines, edited line (FR-009)
  **AC**: all chip, summary and edited-line text lives here; no strings in components.
- [x] T012 [US1] Build `features/sources/components/SentenceSources.tsx` (ADR-006): one row per
  sentence with chips; answer chip is a `<details>` showing the question, with a `title` for
  hover; linking rows plain; the edited line when `text !== result.post`
  **AC**: keyboard opens the answer chip; an index with no matching answer or fact shows the
  bare kind (data-model.md browser state note).
- [x] T013 [US1] Wire it: `RedPenFlow.tsx` keeps `rewriteFacts: Fact[]` (the facts sent, request
  order) beside `rewriteAnswers` and passes both to `RewriteResult.tsx`, which renders
  `SentenceSources` under the text box
  **AC**: Playwright on :3125 (rewrite mocked with `page.route` if free rewrites are used up):
  US1 #1–#5 visible; fact chip date equals the vault's `givenAt`; editing shows the edited
  line; 390 wide no overflow.

**Checkpoint**: US1 done; founder can see chips on a real rewrite.

---

## Phase 4: User Story 2: Unsourced claims are marked in red (P1)

**Goal**: a sentence with a number or name no source has, or too little shared detail, is red.

**Independent test**: a fixture rewrite with one invented sentence: only that one is red.

- [x] T014 [US2] Add tests to `lib/sources/sources.test.ts`
  - A sentence whose details are in no source → `unsourced`, no chip sources needed (US2 #1).
  - A reworded sentence (stems match, word order differs) → not `unsourced` (US2 #2).
  - All traced → no `unsourced` sentence (US2 #3).
  - A sentence otherwise from the post but with an invented number → `unsourced`, `unsourced`
    lists the number, `sources` still lists the post (spec edge case).
  - A detail only present in a voice exemplar (exemplar not passed as a source) → `unsourced`
    (US2 #4).

  **AC**: the claim cases fail first.
- [x] T015 [US2] Add claims (research R3 step 1) to `attributeSentences` in
  `lib/sources/attribute.ts`: numbers by key and names via `unsupportedNames`; any unsourced
  claim makes the sentence `unsourced` and fills data-model.md `SentenceAttribution.unsourced`
  **AC**: T014 passes; T007 still passes.
- [x] T016 [US2] Write ≥ 12 fixtures in `lib/sources/fixtures/*.json` (research R6 shape and
  coverage list) and a fixture runner in `lib/sources/sources.test.ts` that computes SC-001,
  SC-002 and SC-003 over the set and prints per-fixture mismatches; add the timing test (R7)
  **AC**: rates meet 100% / 0 / ≥ 90%; timing mean < 10 ms. If a start threshold must change,
  change it in `defaults.ts` and note the measured reason in research.md R3.
- [x] T017 [US2] Red rows and summary in `SentenceSources.tsx`: "unsourced: check this" in pen
  red with the unsourced numbers and names underlined; summary "N sentences to check" or
  "Every sentence was traced to your words." (copy in `features/sources/copy.ts`)
  **AC**: Playwright with a mocked rewrite: only the invented sentence is red; fully traced
  mock shows the traced line (quickstart §3.3–3.4).

---

## Phase 5: User Story 3: Invented names are caught like invented numbers (P1)

**Goal**: an invented name triggers the single retry and, if it survives, is listed under
"check these".

**Independent test**: model mocked to name "Brightdesk" with no source: one retry naming it;
if it stays, it is flagged.

- [x] T018 [US3] Tests in `lib/fix/fix.test.ts` with a mocked `LlmClient`
  - First draft names "Brightdesk" → exactly 2 calls; the second prompt contains "Brightdesk"
    in the retry note (US3 #1).
  - Retry still names it → `unsupported` contains it after the numbers (US3 #2).
  - Name taken from an answer, also as "Ana's" → no retry for names (US3 #3).
  - Invented name only in the X version → flagged (US3 #5).
  - Failed first draft → no retry even with an invented name (FR-011).
  - `rewritePromptVersion` gives `fix-2…` (ADR-005).

  **AC**: fails first.
- [x] T019 [US3] `lib/prompts/fix.ts`: data-model.md `RewriteProblems.names`,
  `NO_REWRITE_PROBLEMS.names = []`, the names note in `retryNotes` (ADR-005 text),
  `FIX_PROMPT_VERSION = "fix-2"`; `lib/fix/coach.ts`: `problemsIn` adds
  `unsupportedNames(allText(draft), …)`; outcome `unsupported` = numbers then names, deduped
  **AC**: T018 passes; a first-draft prompt is byte-identical to before (existing prompt test).
- [x] T020 [P] [US3] Update `REDPEN_COPY.checkBody` in `features/redpen/copy.ts` to mention names
  (ADR-006 text)
  **AC**: "check these" shows numbers and names together, same place and look.

---

## Phase 6: User Story 4: "Contains a name: OK to publish?" (P2)

**Goal**: a note above Post lists the names in the rewrite; it never blocks Post or Copy.

**Independent test**: rewrite with an answer naming "Ana at Brightdesk": the note lists both;
Post and Copy work.

- [x] T021 [US4] Test in `lib/fix/fix.test.ts`: data-model.md `RewriteOutcome.names` lists every
  name in the final main post, sourced or not, deduped, first appearance first (US4 #1); none →
  `[]` (US4 #2); Hindi → `[]` (FR-012). Then implement in `lib/fix/coach.ts`, add `names` to
  `FixRewriteResponse` in `lib/fix/schema.ts` and return it from the route
  **AC**: test fails first, then passes; contracts/api.md shape.
- [x] T022 [US4] Build `features/sources/components/NameNote.tsx` (copy in
  `features/sources/copy.ts`) and render it in `RewriteResult.tsx` directly above `PostActions`
  when `names.length > 0`; `PostActions.tsx` unchanged
  **AC**: Playwright (quickstart §3.5): note text exact; Post opens LinkedIn and Copy copies
  with the note showing (US4 #3); no note when `names` is empty.

---

## Phase 7: User Story 5: Before and after scores match the roast (P3)

**Goal**: the rewrite's scores and the roast's come from one function.

**Independent test**: for fixture pairs, before = roast(original), after = roast(rewrite).

- [x] T023 [US5] Test in `lib/roast/roast.test.ts`: posts with leading/trailing whitespace parsed
  through `roastRequestSchema` and `fixRewriteRequestSchema` give the same `slopReport` score;
  a 3,000-char rewrite after `parseRewrite` scores the same through the roast schema (research
  R8)
  **AC**: fails first (missing `slopReport`).
- [x] T024 [US5] Add `lib/roast/score.ts` `slopReport(post)`; use it in
  `app/api/roast/route.ts` and for `before`/`after` in `app/api/fix/rewrite/route.ts` (ADR-007)
  **AC**: T023 passes; no other `scoreGenericness(…, AI_CLICHE_LEXICON)` call remains in the
  two routes.

---

## Phase 8: Polish

- [x] T025 Quickstart §1 and §2 on :3125 with the real model: route table, roast parity check,
  and capture 4 real rewrites as fixtures (expected values filled by reading, not copied);
  re-run T016 rates
  **AC**: all rows as expected; rates still pass with the real fixtures; results pasted into
  the PR body.
- [x] T026 Push the branch, open the PR (`feat(sources): …`, draft until founder review), and run
  quickstart §3.1–3.8 with Playwright on the deploy preview at 1440 and 390
  **AC**: all pass at both widths, no console errors, results in the PR body; constitution
  check in plan.md re-ticked; T-list ticked.

---

## Dependencies

- Phase 2 blocks everything. T004 can run beside T002–T003.
- US1 (T007–T013) needs Phase 2. US2 (T014–T017) needs T008 and T012.
- US3 (T018–T020) needs T006 and T009 (constructor, labelled sources); it does not need US2.
- US4 (T021–T022) needs T006 and T009.
- US5 (T023–T024) needs nothing from this feature; it can run any time.
- Polish needs all stories.

## Parallel examples

- Phase 2: T004 alongside T002/T003.
- US1: T011 (copy) alongside T007–T010.
- After T009: US3 (T018–T020) and US4 (T021) can proceed beside US2.
- US5 (T023–T024) beside any phase.

## Implementation strategy

1. Phase 2 + US1 → founder sees chips (MVP checkpoint).
2. US2 + US3 → the honesty part: red marks and names in the retry. This is the roadmap's
   "done when an invented name or number is flagged".
3. US4, US5, then polish and the PR on the deploy preview.
