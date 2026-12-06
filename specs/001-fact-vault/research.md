# Research: Fact Vault

**Feature**: `001-fact-vault` | **Date**: 2026-12-06 | **Plan**: [plan.md](./plan.md)

No `NEEDS CLARIFICATION` remained after the spec's two resolved questions. The items below
settle the design choices the plan depends on, from the existing code and browser platform
behaviour.

## R1. Where and how facts are stored

- **Decision**: one JSON value under the localStorage key `plainspoke-vault`, shape
  `{ version: 1, facts: Fact[] }`, read and written through the existing
  `LocalJsonStore<T>` (`frontend/lib/storage/local.ts`) with a pure `parseVault` parser.
- **Rationale**: the constitution puts Track A user data in the browser. `LocalJsonStore`
  already turns damaged JSON or a failed parse into `null` and reports a refused write as
  `false`. That covers the spec's "damaged data opens empty" and "storage refused" edge cases
  with no new code. The voice profile uses the same pattern (`plainspoke-voice`).
- **Alternatives considered**: IndexedDB has more room but an async API and nothing here
  needs it. At 400 characters a fact, even 1,000 facts is about 0.5 MB, well inside the
  ~5 MB localStorage budget. Separately, one key per fact makes saves non-atomic and listing
  slow.

## R2. Choosing 12 facts when more are saved (FR-006)

- **Decision**: pure `selectFacts(facts, post, limit, stopwords)`:
  1. Tokenise to lowercase words matching `[\p{L}\p{N}][\p{L}\p{N}'’-]*`. Drop tokens shorter
     than 3 characters and those in `VOICE_STOPWORDS` (`lib/voice/stopwords.ts`, injected).
  2. For each fact, score = the number of *distinct* post tokens that appear in the fact's
     answer text or its question.
  3. Sort by score (descending), then `givenAt` (newest first), then `id` so the order is
     stable. Take the first `limit`.
- **Rationale**: the founder chose word overlap with no model call. Distinct-token counting
  stops one repeated word from dominating. Including the question gives a short answer
  ("₹4.2L, 6 weeks") context. Reusing the stopword list avoids a second list. The tie-break
  on `id` makes the result deterministic for tests.
- **Alternatives considered**: TF-IDF adds weighting complexity for little gain at 12 of a
  few dozen facts. Embeddings and model ranking are out of scope by spec.

## R3. Duplicate detection (FR-004, FR-009)

- **Decision**: `factKey = normalise(question) + "\u0000" + normalise(text)`, where
  `normalise` trims, collapses inner whitespace and lowercases. Saves and imports skip any
  fact whose key is already in the vault or earlier in the same batch.
- **Rationale**: this matches the spec's assumption ("same answer text to the same question,
  ignoring case and surrounding spaces"). Collapsing inner whitespace also catches pasted
  double spaces.
- **Alternatives considered**: hashing gives the same result with more code. Matching on
  text alone would wrongly merge the same short answer ("Yes") given to different
  questions.

## R4. Who counts as Pro

- **Decision**:
  - In the browser, Pro means a saved access code is present (`accessCode.trim() !== ""`),
    the same test `useVoiceProfile` uses.
  - On the server, only `fixQuota.codeStatus(code) === "valid"` lifts the free allowance.
    Requests without a valid code are cut to the first 10 facts sent (FR-011).
- **Rationale**: the spec says Pro is identified "the same way as today". A stored but
  invalid or expired code could let a browser keep more than 10 facts locally, but it can
  never get more than 10 into a rewrite. The constitution's rule that the server enforces
  limits covers that case.
- **Alternatives considered**: a code-check endpoint called from the vault is a new API with
  no spec requirement behind it.

## R5. How facts reach the model

- **Decision**:
  - Facts go in a new prompt section, `## The author's saved facts`, built by
    `lib/prompts/vault.ts`. Each entry is a `Q:`/`A:` pair and the section is placed after
    the answers.
  - The file exports `VAULT_PROMPT_VERSION = "vault-1"`, and `rewritePromptVersion` becomes
    `fix-1[+voice-n][+vault-1]`.
  - Fact texts join the `sources` used by `unsupportedNumbers`, so a number that comes from a
    sent fact is never flagged (FR-007, SC-003).
- **Rationale**: Constitution III requires prompts to live in `lib/prompts` with an echoed
  version. Facts are user text, the same trust level as answers, so they get the same
  treatment (spec 002 already scores prompt injection as an ordinary post). Keeping the
  section separate from the answers lets the prompt say which details are new this time and
  which are older.
- **Alternatives considered**: folding facts into `answers` would hit the `max(3)` limit on
  answers and lose the difference between new and older details.

## R6. Export and import in the browser (US4)

- **Decision**:
  - Export: `JSON.stringify` of the file shape (contracts/vault-file.md), turned into a
    `Blob`, an object URL and a temporary `<a download="plainspoke-facts-YYYY-MM-DD.json">`.
  - Import: `<input type="file" accept="application/json,.json">`. Files over 1 MB are
    rejected before reading. `await file.text()`, then `parseVaultFile`, then `importFacts`.
  - Any parse or validation failure rejects the whole file and leaves the vault unchanged.
    A fact over 400 characters, or an empty one, also makes the file invalid: nothing is cut
    silently.
- **Rationale**: no dependency, works in every evergreen browser, including mobile Safari's
  Files picker. All-or-nothing validation is the simplest reading of FR-009 that never
  alters a fact without telling the user.
- **Alternatives considered**: the File System Access API isn't supported in Safari or
  Firefox. Partial import of the valid facts in a damaged file would quietly drop facts.

## R7. Free-limit outcome reporting (FR-010)

- **Decision**: `addFacts(vault, incoming, { limit, now, newId })` returns
  `{ vault, added, duplicates, notKept }`. Duplicates are skipped first. Then new facts are
  added in the order given until `limit`, and the rest count as `notKept`. The UI opens the
  vault paywall when `notKept > 0` and states the number. Pro passes `limit: Infinity`.
- **Rationale**: a single pure function serves both save and import, so the two paths
  cannot drift apart. Counting duplicates separately means "1 answer was not saved" never
  counts an answer that was already in the vault.
- **Alternatives considered**: separate save and import functions would duplicate the
  limit logic.
