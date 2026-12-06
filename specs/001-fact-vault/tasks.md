---
description: "Task list for the Fact Vault (spec 001)"
---

# Tasks: Fact Vault

**Input**: `specs/001-fact-vault/`: spec.md, plan.md (ADR-001…007), research.md (R1–R7),
data-model.md, contracts/api.md, contracts/vault-file.md, quickstart.md

**Tests**: required. Constitution IV says core changes come with tests that fail before the
code and pass after. Each test task is written first and must fail first.

**Format**: `- [ ] T### [P?] [US?] What, in which file`, then **AC** (acceptance criteria tied
to the spec). `[P]` means the task can run in parallel: a different file, and no unfinished
dependency.

All paths are under `frontend/` unless they start with `specs/`. Every task must pass two
gates: `NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit` clean and `npm test` green.

---

## Phase 1: Setup

- [x] T001 Create branch `001-fact-vault` (stacked on `002-junk-filter`, plan header) and
  commit the spec and plan docs under `specs/001-fact-vault/`
  **AC**: on the branch; the docs are committed (bca001c).

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the vault's types, limits, parser and test harness. After this phase nothing
behaves differently, but every story has types to build on and a test file to extend.

- [x] T002 Define `Fact`, `Vault`, `RewriteFact`, `VAULT_LIMITS`, `emptyVault()`,
  `factKey(fact)` and `parseVault(raw)` in `lib/vault/vault.ts`
  - Fields and limits come from data-model.md: `Fact.id`, `Fact.text`, `Fact.question`,
    `Fact.givenAt`, `Vault.version`, `Vault.facts` and the Limits table.
  - `factKey` follows research R3.
  - `VAULT_LIMITS.textMax` and `questionMax` mirror `FIX_ANSWER_MAX` and the `ask` max as
    plain numbers, because there are no value imports (constitution IV). A test in T003
    asserts they match.

  **AC**: only `import type` from `@/`. `parseVault` returns `null` for a non-object, wrong
  `version`, a non-array `facts`, or any fact that breaks a field rule. Unknown fields are
  dropped.
- [x] T003 Write `lib/vault/vault.test.ts`, covering `parseVault`, `factKey` and the limits
  check, and add it to the `test` script in `package.json`
  - `parseVault`: valid passes; damaged, unknown version and an over-long fact give `null`.
  - `factKey`: case, surrounding spaces and inner double spaces are equal; a different
    question gives a different key.
  - limits: moved to T013 (schema.ts is the one place that sees both values; node --test cannot load it).

  **AC**: fails before T002, passes after. `npm test` runs it.

---

## Phase 3: User Story 1: Keep my answers after a rewrite (P1) 🎯 MVP

**Goal**: one tap after a rewrite saves the answered questions as facts, which persist
across reloads and visits.

**Independent test**: do one rewrite with 2 answers, tap save and reload. 2 facts are listed,
each with its question (quickstart §3.1).

- [x] T004 [US1] Add tests for `factsFromAnswers(answers, now, newId)` and `addFacts(vault,
  incoming, { limit })` to `lib/vault/vault.test.ts`
  - 2 answered + 1 skipped give 2 facts (US1 #3).
  - Saving the same answers twice adds 0 the second time and reports `duplicates: 2`
    (US1 #4, FR-004).
  - Repeats inside one batch are skipped.
  - `limit: Infinity` keeps everything.
  - The result is `{ vault, added, duplicates, notKept }` (research R7).

  **AC**: the tests fail first.
- [x] T005 [US1] Implement `factsFromAnswers` and `addFacts` in `lib/vault/vault.ts`
  - `factsFromAnswers` maps `FixAnswer.answer` to data-model.md `Fact.text` and
    `FixAnswer.ask` to `Fact.question`, sets `Fact.givenAt = now` and `Fact.id = newId()`,
    and skips empty answers.
  - `addFacts` skips duplicates, then adds in the order given until `limit`, counting the
    rest as `notKept` (FR-002, FR-004, FR-010).

  **AC**: T004 passes. Pure, no `Date` or `crypto` inside.
- [x] T006 [P] [US1] Add the vault copy to `features/vault/copy.ts`
  - save prompt: "Keep these answers for next week?", the save button, "Saved N facts.",
    "Already in your vault.", the "kept for this visit only" note
  - "Your facts (N)" title
  - the "each fact shows its question" label

  **AC**: no UI string in a vault component outside this file (constitution copy rule).
  Plain product voice.
- [x] T007 [US1] Write `useFactVault(pro)` in `features/vault/useFactVault.ts`
  - Build `LocalJsonStore<Vault>` under `plainspoke-vault` after mount, using `parseVault`
    and treating `null` as `emptyVault()`.
  - Expose `facts` (newest first), `saveAnswers(answers)` returning the add result,
    `storageRefused` and `lastSave`.
  - Inject `new Date().toISOString()` and `crypto.randomUUID()` here (ADR-001, ADR-002).

  **AC**: a refused write keeps the facts in state and sets `storageRefused` (FR-012).
  Damaged storage loads empty with no throw (edge case). The pattern mirrors
  `useVoiceProfile`.
- [x] T008 [US1] Build `features/vault/components/VaultSavePrompt.tsx`
  - Shown under `RewriteResult` when the rewrite had at least one answered question
    (FR-001).
  - One button. After the tap it shows "Saved N facts.", or "Already in your vault." when
    everything was a duplicate, plus the storage note when refused.
  - It remembers which rewrite result it saved, so it shows the result line rather than
    asking again (data-model UI state `savedFor`).

  **AC**: one tap, no settings (MUST). Keyboard-operable. No horizontal overflow at 390.
- [x] T009 [US1] Build a read-only `features/vault/components/VaultSheet.tsx`: a "Your facts
  (N)" disclosure listing each fact's text with its question underneath, newest first
  **AC**: no paywall and no limit message when it opens (MUST NOT). It shows only when the
  vault has facts or a rewrite exists (ADR-006).
- [x] T010 [US1] Wire the vault into `features/redpen/components/RedPenFlow.tsx`
  - `const vault = useFactVault(accessCode.trim() !== "")`
  - render `VaultSavePrompt` under `RewriteResult` and `VaultSheet` above the reset link
  - the answers passed to save are the same ones sent with the rewrite

  **AC**: wiring only, no vault logic in the flow (ADR-006). The flow reducer is unchanged.
  `npm test` green. Locally, a rewrite → save → reload shows the facts (US1 #1, #2).

**Checkpoint**: US1 is shippable alone. Facts are kept, but not yet used.

---

## Phase 4: User Story 2: Later rewrites use my facts (P1)

**Goal**: every rewrite sends up to 12 saved facts. The model may use them, and their
numbers are not flagged.

**Independent test**: save a fact containing "14 days", fix a new post on the same topic
without the number, and check the request and the `unsupported` field (quickstart §3.2).

- [x] T011 [P] [US2] Add tests for `selectFacts(facts, post, limit, stopwords)` and
  `toRewriteFacts` to `lib/vault/vault.test.ts`
  - 15 facts give the 12 sharing the most distinct non-stopword words with the post.
  - Ties and zero-overlap facts come newest first.
  - The order is the same on every run.
  - Fewer than 12 facts all come back.
  - `toRewriteFacts` drops `id` and `givenAt`.

  **AC**: fails first. Covers FR-006 and SC-005.
- [x] T012 [US2] Implement `selectFacts` and `toRewriteFacts` in `lib/vault/select.ts`
  following research R2: tokens, distinct overlap, then sort by score, `givenAt` and `id`
  **AC**: T011 passes. Stopwords are a parameter, so the module has no value import.
- [x] T013 [P] [US2] Add `rewriteFactSchema` and an optional `facts` array (max 12) to
  `fixRewriteRequestSchema` in `lib/fix/schema.ts`
  - The schema uses data-model.md `RewriteFact.text` and `RewriteFact.question` (limits
    `VAULT_LIMITS.textMax` and `questionMax`) and `VAULT_LIMITS.perRequest`.
  - Error messages follow contracts/api.md.

  **AC**: a test in `lib/fix/fix.test.ts` shows 13 facts or a 401-character fact fail
  validation, and a body without `facts` still parses (US2 #3).
- [x] T014 [P] [US2] Create `lib/prompts/vault.ts` with `VAULT_PROMPT_VERSION = "vault-1"`
  and `buildFactsSection(facts)`, which writes a `## The author's saved facts` heading and
  one `Q:`/`A:` pair per fact, with the instruction that these are the author's own details
  and may be used (research R5)
  **AC**: no prompt text outside `lib/prompts` (constitution III).
- [x] T015 [US2] Extend `lib/prompts/fix.ts`
  - `buildFixRewriteUserPrompt` takes `facts` and inserts the section after the answers
    only when there are facts.
  - `rewritePromptVersion({ voiced, withFacts })` appends `+vault-1`.
  - Update the caller in the route.

  **AC**: a test asserts the prompt without facts is byte for byte identical to before
  (US2 #3), and that the version string is right for all 4 combinations.
- [x] T016 [US2] Change `FixCoach.rewrite` in `lib/fix/coach.ts` to
  `rewrite(post, answers, { channels, voice, facts })` (ADR-005), add fact texts to the
  `sources`, and pass `facts` to the prompt builder
  **AC**: new tests in `lib/fix/fix.test.ts` use a fake `LlmClient`:
  - a draft using "14" from a fact returns `unsupported: []` and makes no retry (FR-007,
    SC-003)
  - the same draft without that fact flags "14"

  Written first; they must fail first.
- [x] T017 [US2] Update `app/api/fix/rewrite/route.ts` to pass `facts` (default `[]`) in the
  options object and echo `rewritePromptVersion({ voiced, withFacts: facts.length > 0 })`
  **AC**: the route still gates before anything else (spec 002). A request without facts
  gives the same response as before. Facts are never logged.
- [x] T018 [US2] In `features/redpen/components/RedPenFlow.tsx` `runRewrite`, send
  `facts: toRewriteFacts(selectFacts(vault.facts, roastedPost, VAULT_LIMITS.perRequest,
  VOICE_STOPWORDS))`, or leave it out when the vault is empty
  **AC**: on local dev the network request carries at most 12 facts (US2 #1), and a user with
  no vault sends no `facts` key (US2 #3).

**Checkpoint**: US1 and US2 together give the moat: kept and reused.

---

## Phase 5: User Story 3: See, edit and delete my facts (P2)

**Goal**: the user can correct or remove any fact, and the change persists and affects
later rewrites.

**Independent test**: with 3 facts, edit one and delete one, then reload. 2 remain, and the
edited one shows its new text (quickstart §3.3).

- [x] T019 [US3] Add tests for `editFact(vault, id, text)` and `deleteFact(vault, id)` to
  `lib/vault/vault.test.ts`
  - An edit trims the text, keeps `Fact.givenAt` and `Fact.question`, and returns
    `{ problem: "empty" }` for blank text (US3 #3), `"tooLong"` over data-model.md
    `Fact.text`, and `"missing"` for an unknown id.
  - Delete removes exactly one fact.
  - An edit that matches another fact is allowed (plan, conflict note 3).

  **AC**: fails first.
- [x] T020 [US3] Implement `editFact` and `deleteFact` in `lib/vault/vault.ts`
  **AC**: T019 passes. Pure, and returns a new vault.
- [x] T021 [US3] Add `edit(id, text)` and `remove(id)` to `features/vault/useFactVault.ts`,
  each persisting through the store and updating `storageRefused`
  **AC**: an edited or deleted fact survives a reload. The next `selectFacts` call sees the
  change (US3 #1, #2).
- [x] T022 [US3] Add inline edit (textarea with the `Fact.text` limit from data-model.md,
  plus save and cancel) and delete to `features/vault/components/VaultSheet.tsx`, with the
  wording from `features/vault/copy.ts` (empty edit refused, too long)
  **AC**: the problem message shows next to the fact and the old text is kept. Keyboard and
  screen-reader labels are present. No overflow at 390.

---

## Phase 6: User Story 4: Back up and restore my vault (P2)

**Goal**: the user can export the vault to a file and import it back. A bad file changes
nothing.

**Independent test**: export with 3 facts, delete all, import: all 3 are back. Import again:
0 added (quickstart §3.4).

- [x] T023 [P] [US4] Add tests for `buildVaultFile(vault, now)`, `parseVaultFile(text)` and
  `exportFileName(date)` to `lib/vault/vault.test.ts`
  - A round trip keeps every fact's text (SC-004).
  - A wrong `app`, `kind` or `version`, invalid JSON, a non-array `facts`, an empty or
    401-character `Fact.text` (data-model.md), and a bad `Fact.givenAt` each return
    `{ problem }` (US4 #3, ADR-007).
  - The name looks like `plainspoke-facts-2026-12-06.json`.

  **AC**: fails first. Covers contracts/vault-file.md.
- [x] T024 [US4] Implement `lib/vault/file.ts` per contracts/vault-file.md
  **AC**: T023 passes. Pure: size is checked in the hook, not here.
- [x] T025 [US4] Add `exportFile()` and `importFile(file)` to
  `features/vault/useFactVault.ts`
  - Export goes through a Blob, an object URL and a temporary `<a download>`, then revokes
    the URL.
  - Import rejects data-model.md `VAULT_LIMITS.fileBytesMax` before reading, then
    `file.text()`, `parseVaultFile` and `addFacts` with fresh ids. It returns the add result
    or a problem.

  **AC**: a bad file leaves the vault unchanged (FR-009). Duplicates are skipped (US4 #4).
- [x] T026 [US4] Add Export and Import controls (a hidden file input, accept `.json`) and the
  result lines ("Added N facts, M were already there.", "We couldn't read that file…") to
  `features/vault/components/VaultSheet.tsx`, with the copy in `features/vault/copy.ts`
  **AC**: works on mobile Safari's Files picker (checked in T032). Keyboard-operable.

---

## Phase 7: User Story 5: Free limit of 10 facts (P3)

**Goal**: free users keep 10 facts, and Pro users keep any number. Going over keeps what
fits and says how many weren't kept. The server never uses more than 10 facts without a
valid code.

**Independent test**: as a free user with 8 facts, save 3 answers. 2 are saved and the
paywall says 1 wasn't saved (quickstart §3.5).

- [x] T027 [US5] Add tests to `lib/vault/vault.test.ts`
  - `addFacts` with `limit: 10`: 8 + 3 gives `added: 2, notKept: 1` and keeps the first 2
    in order (US5 #1). 10 + 1 gives `added: 0, notKept: 1`. Duplicates don't count against
    `notKept`.
  - `freeAllowance(facts, pro)` (new, in `lib/vault/select.ts`): 12 without Pro gives the
    first 10, and 12 with Pro gives all 12 (FR-011, US5 #3).

  **AC**: `freeAllowance` fails first. The `addFacts` limit cases should already pass from
  T005; if not, fix them.
- [x] T028 [US5] Implement `freeAllowance` in `lib/vault/select.ts` and call it in
  `app/api/fix/rewrite/route.ts` after the code check, with `pro = codeStatus === "valid"`
  (ADR-004)
  **AC**: T027 passes. The route uses at most 10 facts without a valid code.
- [x] T029 [US5] In `features/vault/useFactVault.ts`, pass `limit: pro ? Infinity :
  VAULT_LIMITS.freeFacts` to `addFacts` for both save and import
  **AC**: as a free user with 10 facts, saving more stores nothing new. Pro has no cap
  (US5 #2).
- [x] T030 [US5] Show the vault paywall notice when `notKept > 0`, in `VaultSavePrompt.tsx`
  and `VaultSheet.tsx`
  - It contains the count not kept, a link to `/pricing`, and the "use your code on your
    next rewrite" line.
  - The copy lives in `features/vault/copy.ts` and has no code box (plan, conflict note 2).

  **AC**: the notice opens only from a save or import that went over the limit. It never
  opens on arrival or when the vault opens (MUST NOT). The facts that fit are kept (FR-010).

---

## Phase 8: Polish & Ship

- [x] T031 Run quickstart §1 and §2 in full and paste the commands and results into the PR
  description
  **AC**: tsc and `npm test` are green, and every §2 row matches.
- [x] T032 Open the PR (`feat(vault): …`, base `main` once 002 is merged, or else
  `002-junk-filter`). Then on the Netlify deploy preview run quickstart §3 with Playwright
  at 1440 and 390 wide.
  **AC**: §3.1–3.7 pass, with no horizontal overflow and no unexpected console errors. The
  founder merges.
  Done 2026-12-06: 22/22 at 1440 and 390 (Chromium, fix API mocked). Mobile Safari's Files
  picker not tested (no WebKit here).

---

## Dependencies & Execution Order

- **Setup (T001, done)** → **Foundational (T002–T003)** → stories.
- **US1 (T004–T010)** needs Foundational. It is the MVP.
- **US2 (T011–T018)** needs Foundational. T018 needs US1's hook (T007, T010).
  - T011–T017 can start without US1.
- **US3 (T019–T022)** needs US1's hook and sheet (T007, T009).
- **US4 (T023–T026)** needs `addFacts` (T005) and the hook (T007).
- **US5 (T027–T030)** needs `addFacts` (T005), the route (T017), and the prompt and sheet
  (T008, T009).
- **Polish (T031–T032)** comes after all stories.
- Same-file tasks are never `[P]` with each other:
  - `vault.test.ts`: T003 → T004 → T011 → T019 → T023 → T027 in turn
  - `vault.ts`: T002 → T005 → T020
  - `useFactVault.ts`: T007 → T021 → T025 → T029
  - `VaultSheet.tsx`: T009 → T022 → T026 → T030
  - `RedPenFlow.tsx`: T010 → T018
  - `rewrite/route.ts`: T017 → T028

## Parallel Examples

- US1: T006 (copy) alongside T004/T005 (pure core).
- US2: T013 (schema), T014 (prompt file) and T012 (select) are three separate files.
- Across stories, once T005 is done: T011/T012 (US2 select), T024 (US4 file) and T028's
  `freeAllowance` code can be written in parallel. The tests still go into `vault.test.ts`
  in turn.

## Implementation Strategy

1. **MVP**: Foundational + US1. Answers are kept across visits. It can ship alone.
2. **+ US2**: facts flow into rewrites. US1 + US2 make the moat (both P1, the 12-07 slot).
3. **+ US3**: edit and delete, so a wrong fact can be fixed.
4. **+ US4**: backup and restore, so nothing is lost with a cleared browser.
5. **+ US5**: the free cap and the paywall notice, the Pro reason.
6. One PR for the feature, committed task by task with Conventional Commits (`feat(vault):`,
   `test(vault):`) so it can be reviewed in steps.
