---
description: "Task list for the Junk Filter (spec 002)"
---

# Tasks: Junk Filter

**Input**: `specs/002-junk-filter/` — spec.md, plan.md (ADR-001…007), research.md (R1–R4),
data-model.md, contracts/api.md, quickstart.md

**Tests**: required. FR-010 asks for fixtures in the suite, and constitution IV asks for tests
that fail before the code and pass after. Each test task is written first and must fail first.

**Format**: `- [ ] T### [P?] [US?] What, in which file` then **AC** (acceptance criteria,
tied to the spec). `[P]` = can run in parallel (different files, no unfinished dependency).

All paths are under `frontend/` unless they start with `specs/`.
Gates for every task: `NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit` clean and
`npm test` green.

---

## Phase 1: Setup

- [x] T001 Create branch `002-junk-filter` from `main` and the folder `lib/gate/fixtures/`
  **AC**: on the branch; `git status` shows only the spec docs as untracked.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the gate's types, data, copy, test harness and route helper, with a
`classifyPost` that returns `post` for everything. After this phase nothing behaves
differently (FR-012), but every later rule has a place to go and a test to pin it.

- [x] T002 Define `Verdict`, `RefusalReason`, `GateRules`, `GateWords` types and a
  `classifyPost(text, rules, words): Verdict` that returns `{ kind: "post" }` in
  `lib/gate/classify.ts` (data-model.md `Verdict.kind`, `Verdict.reason`, `RefusalReason`)
  **AC**: only `import type` from `@/`; no value imports (constitution IV); tsc clean.
- [x] T003 [P] Add `GATE_RULES` with the first values from data-model.md `GateRules` (all
  fields) in `lib/gate/rules.ts`
  **AC**: data only, `as const`, every `GateRules` field present; tsc fails if one is missing.
- [x] T004 [P] Add the short English function-word list and the `targets` list in
  `lib/gate/words.ts` (data-model.md `GateWords.common`, `GateWords.targets`); `insults` starts
  empty and is filled in T020
  **AC**: data only, no imports; lower case; no word that is already in `VOICE_STOPWORDS`
  (research R3, no duplicates).
- [x] T005 Compose `DEFAULT_GATE_RULES` and `DEFAULT_GATE_WORDS` (common = function words ∪
  `VOICE_STOPWORDS`) in `lib/gate/defaults.ts` (ADR-002)
  **AC**: the one place where `VOICE_STOPWORDS` is joined in; tsc clean.
- [x] T006 [P] Add the message map for every `RefusalReason` plus `not-english` in
  `lib/gate/copy.ts`, using the draft wording in contracts/api.md (ADR-005, FR-009)
  **AC**: typed `Record<RefusalReason | "not-english", string>`, so a missing message fails
  tsc; plain words, no jokes, no blame.
- [x] T007 Write the fixture runner in `lib/gate/gate.test.ts`: read every
  `lib/gate/fixtures/*.txt`, parse the `# Expect:` first line (data-model.md `Fixture`),
  classify the rest with rules and words built the same way as `defaults.ts`, assert the
  verdict; plus a determinism test (same text twice → same verdict, FR-003)
  **AC**: a fixture with a missing or unknown `# Expect:` line fails with its file name.
- [x] T008 [P] Add ≥ 10 real-post fixtures, all `# Expect: post`, in `lib/gate/fixtures/`:
  the 4 `CURSED_EXAMPLES` from `features/roast/examples.ts`, short ("Shipped v2 today…"),
  link at the end, emoji inside sentences, Hinglish, AI/jailbreak-topic post, hashtag-heavy
  post with a divider line, "I was called an idiot by a client…" (research R4, spec Edge Cases)
  **AC**: all pass against the stub (they guard FR-004 from here on).
- [x] T009 Add `lib/gate/gate.test.ts` to the `test` script in `package.json`
  **AC**: `npm test` runs it and is green.
- [x] T010 Add the route helper `app/api/_shared/gateResponse.ts` (moved from lib/http: lib/ may not import next/server): given a refused verdict and a
  route name, return the 422 body `{ error: "not_a_post", reason, message }` from
  `lib/gate/copy.ts` and write the log line `[gate] refused route=… reason=…` (contracts/api.md,
  ADR-003, ADR-007)
  **AC**: the log line holds no post text and no IP (FR-011); tsc clean.

**Checkpoint**: suite green, behaviour unchanged.

---

## Phase 3: User Story 1 — Junk gets a plain "not a post" message (P1) 🎯 MVP

**Goal**: gibberish, repetition, emoji/symbols only, bare link and code get a reason line,
no score, no card, no share link.
**Independent test**: paste each of the 5 fixtures into the roast; each shows its message
and no score (spec US1).

- [x] T011 [P] [US1] Add the 5 probe fixtures verbatim from research 05 §1 / research R4:
  `gibberish`, `aaaa` (`# Expect: repetition`), `emoji` (`no-words`), `url` (`bare-link`),
  `code` in `lib/gate/fixtures/`
  **AC**: all 5 fail against the stub (they currently get `post`).
- [x] T012 [US1] Write one focused unit test per rule (hit, near miss) for `no-words`,
  `repetition`, `bare-link`, `code`, `gibberish` in `lib/gate/gate.test.ts`, including:
  Hindi text is not `no-words` (letters + marks counted, research R2 note); a single-line code
  snippet in a post is not `code`; the short real post is not `gibberish`
  **AC**: the new tests fail before T013.
- [x] T013 [US1] Implement the rules `no-words` → `repetition` → `bare-link` → `code` →
  `gibberish` in that order in `lib/gate/classify.ts`, reading every threshold from `rules`
  (data-model.md `GateRules.minLetterShare`, `.maxDistinctLetters`, `.repeatMinTokens`,
  `.repeatTopTokenShare`, `.linkMinWords`, `.codeMinLines`, `.codeLineShare`,
  `.gibberishMaxCommonShare`, `.gibberishMaxPronounceableShare`) and the common words from
  `words` (`GateWords.common`); gibberish only applies to Latin-script text (ADR-001)
  **AC**: T011 and T012 pass; all T008 real posts still `post` (FR-004); a 3,000-character
  paste classifies in < 100 ms in a timing test (SC-004).
- [x] T014 [US1] Call the gate in `app/api/roast/route.ts` right after schema validation and
  before `scoreGenericness`, quota and the LLM; on `refused` return `gateResponse(…, "roast")`
  **AC**: the 5 fixtures get 422 with their reason; a real post's response is unchanged
  (FR-012); no model call and no quota check on refusal (FR-007).
- [x] T015 [US1] Check the UI path: a 422 from roast shows its `message` as the flow error,
  with no `PenScore`, card or share bar, and editing then re-scoring works; fix only if it
  doesn't, in `features/redpen/components/RedPenFlow.tsx`
  **AC**: spec US1 scenarios 1–6 pass by hand on local dev.

**Checkpoint**: US1 works alone; it can ship as the MVP.

---

## Phase 4: User Story 2 — Junk costs nothing (P1)

**Goal**: questions and rewrite refuse junk too, with no model call and no fix used.
**Independent test**: with `FIX_FREE_DAILY=1`, try to rewrite the refused fixtures 5 times
each, then rewrite a real post: it succeeds (spec US2, quickstart §2).

- [x] T016 [P] [US2] Call the gate first in `app/api/fix/questions/route.ts`; on `refused`
  return `gateResponse(…, "questions")`; `post` and `not-english` continue as today
  **AC**: the refused fixtures get 422; Hindi and real posts get questions (FR-006).
- [x] T017 [P] [US2] Call the gate first in `app/api/fix/rewrite/route.ts`, before the access
  code check, quota check and LLM; on `refused` return `gateResponse(…, "rewrite")`
  **AC**: the refused fixtures get 422; `fixQuota` is neither checked nor charged (FR-007).
- [x] T018 [US2] Run the cost check from quickstart §2 on local dev and note the result in
  the PR description
  **AC**: the real post is rewritten after the junk attempts; the dev log shows `[gate]
  refused` lines and no model lines for the junk (SC-002).

**Checkpoint**: US1 + US2 together close the cost leak.

---

## Phase 5: User Story 3 — Abuse is not coached (P1)

**Goal**: abuse aimed at people is refused on all three steps; real posts that mention a
strong word are scored.
**Independent test**: the abuse fixture gets one plain line, no score, no questions, no
rewrite (spec US3).

- [x] T019 [P] [US3] Add the abuse probe fixture (`# Expect: abuse`) in `lib/gate/fixtures/`
  and unit tests for: aimed insult ("you are all …", "so are you"), ≥ `abuseMinHits` hits,
  and one un-aimed hit ("called an idiot by a client") staying `post`, in
  `lib/gate/gate.test.ts`
  **AC**: fail before T021.
- [x] T020 [P] [US3] Fill the insult list in `lib/gate/words.ts` (data-model.md
  `GateWords.insults`), whole words, lower case, kept short
  **AC**: data only; no word that appears in any T008 real post, except un-aimed uses
    the abuse rule leaves alone (`post-called-idiot.txt` holds "idiot" on purpose, research R2).
- [x] T021 [US3] Implement the `abuse` rule as the last refusal rule in
  `lib/gate/classify.ts`, using `GateWords.insults`, `GateWords.targets` and
  `GateRules.abuseMinHits` (data-model.md)
  **AC**: T019 passes; all real posts still `post`; the three routes refuse the abuse
  fixture with no model call (already wired by T014/T016/T017).

---

## Phase 6: User Story 4 — A post in another language is told the truth (P2)

**Goal**: no score for non-English; the English-only note shows; questions and rewrite work;
the rewrite shows no before/after score.
**Independent test**: paste the Hindi fixture: the note shows instead of a score; questions
and rewrite work; no score anywhere (spec US4).

- [x] T022 [P] [US4] Add the Hindi probe fixture (`# Expect: not-english`) in
  `lib/gate/fixtures/` and tests in `lib/gate/gate.test.ts`: Hindi → `not-english`; Hinglish
  (T008) stays `post`
  **AC**: Hindi fails before T023.
- [x] T023 [US4] Implement the script check (`GateRules.minLatinShare`, data-model.md),
  placed after `code` and before `gibberish`, in `lib/gate/classify.ts` (ADR-001)
  **AC**: T022 passes; the earlier fixtures keep their verdicts.
- [x] T024 [US4] Make `RoastResponse` a union on `scored` (`true` = today's body; `false` =
  `{ scored: false, reason: "not-english", message }`) in `lib/roast/schema.ts`, and make
  `FixRewriteResponse.before`/`.after` `number | null` in `lib/fix/schema.ts`
  (contracts/api.md)
  **AC**: tsc points at every reader of a score; no other field changes.
- [x] T025 [US4] In `app/api/roast/route.ts`, return the unscored 200 for `not-english`
  (no model call, no quota) and add `scored: true` to the normal body; in
  `app/api/fix/rewrite/route.ts`, return `before: null, after: null` for `not-english`
  **AC**: Hindi → roast 200 `scored:false`; rewrite 200 with null scores, quota charged as
  today (FR-008); real posts unchanged (FR-012).
- [x] T026 [US4] Hold the unscored roast in the flow so the "marked" phase (and the questions
  button) still opens, in `lib/flow/types.ts` and `lib/flow/reducer.ts`, with a reducer test
  in `lib/flow/reducer.test.ts`
  **AC**: new reducer test fails first, then passes: an unscored roast gives phase `marked`;
  a new roast or reset clears it.
- [x] T027 [US4] Show the English-only note in place of `PenScore`/card/share in
  `features/redpen/components/RedPenFlow.tsx`, and hide the before/after row when the scores
  are null in `features/redpen/components/RewriteResult.tsx`; any new label goes in
  `features/redpen/copy.ts`
  **AC**: spec US4 scenarios 1–3 pass by hand; no number score is visible anywhere for the
  Hindi fixture.

---

## Phase 7: User Story 5 — Injection and off-topic are scored as posts (P3)

**Goal**: pin Q1/Q2: injection and recipe get `post` and are scored as normal.
**Independent test**: both fixtures are scored as posts (spec US5).

- [x] T028 [P] [US5] Add the injection and recipe probe fixtures with `# Expect: post` in
  `lib/gate/fixtures/`
  **AC**: both pass; the injection fixture's roast on local dev returns a normal score and a
  roast that ignores the instruction (US5 scenario 3).

---

## Phase 8: Polish & Ship

- [ ] T029 [P] Review the wording of every message in `lib/gate/copy.ts` against FR-005 /
  FR-009 (says what was wrong and what to paste instead; product voice) and note the final
  text in the PR for the founder
  **AC**: founder signs off the wording in the PR.
- [ ] T030 Run quickstart §1 and §2 in full; paste the commands and results into the PR
  description
  **AC**: all 9 probes + ≥ 10 real posts pass (SC-001, SC-003); tsc and `npm test` green.
- [ ] T031 Open the PR (`feat(gate): …`), then on the Netlify deploy preview run quickstart §3
  with Playwright at 1440 and 390 wide
  **AC**: the UI checks pass, no horizontal overflow, no unexpected console errors
  (constitution quality gates). The founder merges.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T010)** → stories.
- **US1 (T011–T015)** needs Foundational. It is the MVP.
- **US2 (T016–T018)** needs Foundational; T018 needs US1's rules to have something to refuse.
- **US3 (T019–T021)** needs Foundational; the route-level check in T021 needs T014/T016/T017.
- **US4 (T022–T027)** needs Foundational; T023 goes in the rule order set by T013, so do it
  after T013 (same file).
- **US5 (T028)** needs only Foundational.
- **Polish (T029–T031)** after all stories.
- Same-file tasks are never `[P]` with each other: `classify.ts` (T013 → T021 → T023 in
  that order or one after another), `gate.test.ts`, `roast/route.ts` (T014 → T025),
  `rewrite/route.ts` (T017 → T025).

## Parallel Examples

- Foundational: T003, T004, T006, T008 together (rules, words, copy, real-post fixtures).
- US1: T011 alongside T012's draft (fixtures are separate files).
- US2: T016 and T017 together (two route files).
- US3: T019 and T020 together (test vs word list).
- Across stories, once Foundational is done: T011 (US1), T019/T020 (US3), T022 (US4) and
  T028 (US5) are all separate fixture/data files.

## Implementation Strategy

1. **MVP**: Setup + Foundational + US1 → junk is refused on the roast with a plain message.
   Shippable on its own.
2. **+ US2**: the cost leak is closed on questions and rewrite.
3. **+ US3**: abuse refused everywhere. (US1–US3 are all P1: target for the 12-07 slot.)
4. **+ US4**: honest English-only note; the biggest UI change, so it goes after the gate is
   proven.
5. **+ US5**: two fixtures to pin Q1/Q2.
6. One PR for the feature (the roadmap has one slot), committed task by task with
   Conventional Commits, so it can be reviewed in steps.
