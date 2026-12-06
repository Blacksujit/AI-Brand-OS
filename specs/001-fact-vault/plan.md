# Implementation Plan: Fact Vault

**Branch**: `001-fact-vault` (stacked on `002-junk-filter`) | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-fact-vault/spec.md`

## Summary

Interview answers become facts the user owns, stored in their browser under one versioned
localStorage key.

- **Pure core** (`lib/vault`): turns answers into facts, removes duplicates, applies the free
  limit, edits and deletes, picks the 12 facts that best match a post, and reads and writes
  the export file.
- **One hook** (`useFactVault`): connects that core to `LocalJsonStore`.
- **UI**: after a rewrite, a one-tap save prompt. A "Your facts" sheet lists, edits,
  deletes, exports and imports facts.
- **Rewrite route**: accepts up to 12 facts, cuts them to 10 without a valid code, adds them
  to the prompt in a versioned section, and counts their numbers as supported.

There is no new dependency, no server storage and no model call to pick facts.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24, Next.js app router (existing)

**Primary Dependencies**: none new (zod, React and Next are already present)

**Storage**: browser localStorage key `plainspoke-vault`, `{ version: 1, facts }`, via the
existing `LocalJsonStore`. The server stays stateless.

**Testing**: `node --test` on pure modules (`npm test`), `tsc`, Playwright on the deploy
preview at 1440 and 390 wide

**Target Platform**: Netlify (Next.js server routes) + evergreen browsers incl. mobile Safari

**Project Type**: web application (`frontend/` holds UI and API routes)

**Performance Goals**: a save takes one tap and finishes in under 2 s (SC-001). In practice
it is a synchronous localStorage write of well under 1 ms. Picking 12 facts from 1,000 is
also well under 10 ms.

**Constraints**:
- zero paid tools
- facts are never stored or logged on the server
- at most 12 facts per request, at most 400 characters each
- a user with no vault sees no change

**Scale/Scope**:
- 1 new pure module (`lib/vault`), 1 new prompt file, 1 hook, 2 components, 1 copy file
- 1 route change and 1 coach change

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design.*

| Principle | How the plan complies | Status |
|---|---|---|
| I. Spec before code | Spec approved with Q1/Q2 resolved. This plan stops for approval; tasks come next. | ✅ |
| II. Single responsibility, DI | `vault.ts` changes the vault, `select.ts` ranks facts, `file.ts` reads and writes the export file, the hook handles I/O, components render. Clock, id maker, storage and stopwords are all injected (ADR-002). | ✅ |
| III. Prompts are data | The facts section lives in `lib/prompts/vault.ts` with `VAULT_PROMPT_VERSION`, echoed in `promptVersion` (ADR-005). | ✅ |
| IV. Pure, tested core | `lib/vault/*` uses type-only imports and has no `window`. Tests are written first for each operation. | ✅ |
| V. Honest by design | Only the user's own answers become facts, and edits are the user's own. Fact numbers count as supported. Unsupported numbers are still flagged. Nothing is cut silently (ADR-007). | ✅ strengthens |
| VI. Typed code | `Vault`, `Fact`, `RewriteFact` and the results of the operations are typed. Strict `tsc`. | ✅ |
| Zero paid tools | localStorage, Blob and File APIs only | ✅ |
| Track A storage, stateless server, bounded requests | browser only; the request has at most 12 facts of at most 400 chars (ADR-001, ADR-004) | ✅ |
| Free vs Pro limits on the server | the server cuts requests without a valid code to 10 facts; the UI also enforces 10 when saving (ADR-004) | ✅ |
| UI copy in `copy.ts` | `features/vault/copy.ts` | ✅ |

**Spec compliance**

| Spec item | Where it is met |
|---|---|
| FR-001 one-tap save after a rewrite with answers | ADR-006 `VaultSavePrompt` |
| FR-002 fact = answer + question + date | data-model `Fact`, `factsFromAnswers` |
| FR-003 persists across visits | ADR-001 |
| FR-004 no duplicates | research R3 `factKey`, `addFacts` |
| FR-005 view, edit, delete | ADR-006 `VaultSheet`, `editFact`, `deleteFact` |
| FR-006 ≤ 12, best word overlap, newest on ties | ADR-003, research R2 |
| FR-007 only sent facts; their numbers not flagged | ADR-005, contracts/api.md |
| FR-008 / FR-009 export and import, validated, deduped | ADR-007, contracts/vault-file.md |
| FR-010 free 10, keep what fits, paywall with count | ADR-004, research R7 |
| FR-011 server limits and free cut | ADR-004, contracts/api.md |
| FR-012 storage refused → note | ADR-001, data-model UI state |
| MUST NOT: server storage, tags, paywall on arrival or viewing, silent cuts | ADR-001, no category field, ADR-006 (paywall only from `notKept > 0`), ADR-007 |

**Conflicts found**: none. Three details the spec doesn't decide are settled here and listed
for founder review:

1. **At least one answer is still required to rewrite.** The rewrite schema already refuses
   a request with no answered question, and the spec says a user without a vault should see
   no change. So saved facts do not replace answering this post's questions. Making them a
   substitute would be a spec change and belongs to a later spec, "questions that target
   gaps in the vault".
2. **The vault paywall has no access-code box.** It links to Pro, states the count that
   wasn't kept, and says a code is entered at the next rewrite (ADR-006). Taking a code
   there would mean accepting a code the server hasn't checked (research R4).
3. **An edit can turn a fact into a copy of another.** It is allowed, and duplicates are
   only checked on save and import. Both facts stay, and the user can delete one. Blocking
   it would add a message the spec doesn't have.

## Architecture Decisions

### ADR-001: One versioned localStorage value through `LocalJsonStore`

- **Context**:
  - Facts must survive reloads and restarts (FR-003).
  - They must never reach a server store (MUST NOT).
  - Damaged data has to open as an empty vault (edge case).
  - A refused write has to be reported (FR-012).
- **Decision**:
  - Store `{ version: 1, facts }` under `plainspoke-vault` with the existing
    `LocalJsonStore<Vault>` and a pure `parseVault`. Any invalid part turns the whole value
    into `null`, which loads as an empty vault.
  - `save()` returning `false` keeps the vault in memory and sets `storageRefused`.
- **Consequences**:
  - No new storage code.
  - Data is tied to one browser, which export and import cover (US4).
  - The `version` field leaves room for a v2 migration (for example fact kinds) inside
    `parseVault`.

### ADR-002: Pure `lib/vault` with injected clock, id and stopwords

- **Context**: Constitution IV requires pure, testable logic with no value imports. The
  same add-with-limit logic serves both save and import (FR-010).
- **Decision**:
  - `lib/vault/vault.ts` holds the types, `VAULT_LIMITS`, `parseVault`, `factKey`,
    `factsFromAnswers`, `addFacts`, `editFact` and `deleteFact`.
  - `lib/vault/select.ts` holds `selectFacts` and `toRewriteFacts`.
  - `lib/vault/file.ts` holds `buildVaultFile`, `parseVaultFile` and `exportFileName`.
  - `now` and `newId` are arguments, and stopwords are a parameter.
- **Consequences**:
  - Every acceptance scenario that involves no rendering is a millisecond unit test.
  - The hook is the only place that touches `window`, `Date` or `crypto`.

### ADR-003: Word-overlap ranking in the browser, cap checked on the server

- **Context**: FR-006 asks for the 12 facts with the most words in common with the post,
  with no model call. FR-011 asks the server to enforce the limits.
- **Decision**:
  - The browser ranks facts (research R2) and sends at most 12, in ranked order.
  - The server rejects more than 12 with a 400.
  - The server does not rank again; it only cuts for free users (ADR-004).
- **Consequences**:
  - The browser already holds the facts, so ranking there costs nothing.
  - The server stays simple and stateless.
  - A modified client can choose which ≤ 12 facts to send, but can only send its own
    facts, so nothing is lost by trusting that choice.

### ADR-004: Free allowance enforced in both places

- **Context**: Free users keep 10 facts, and Pro users have no limit (FR-010). The server
  must cut requests that lack a valid code (FR-011, US5 #3).
- **Decision**:
  - The browser passes `limit = pro ? Infinity : 10` to `addFacts` on save and import.
  - In the route, after the code check: if the code is not `valid`, it keeps
    `facts.slice(0, VAULT_LIMITS.freeFacts)`.
- **Consequences**:
  - A user whose code has expired keeps their stored facts in the browser, and nothing is
    deleted.
  - Their rewrites use only the top 10 facts.

### ADR-005: Facts get their own versioned prompt section and count as sources

- **Context**:
  - Constitution III requires prompts to live in `lib/prompts` with an echoed version.
  - FR-007 says numbers from sent facts must not be flagged.
  - The `FixCoach.rewrite` parameter list is already long (post, answers, channels, voice).
- **Decision**:
  - Add `lib/prompts/vault.ts`, which exports `VAULT_PROMPT_VERSION = "vault-1"` and
    `buildFactsSection(facts)`.
  - `buildFixRewriteUserPrompt` takes `facts` and inserts the section after the answers when
    there are any.
  - `rewritePromptVersion({ voiced, withFacts })` appends `+vault-1`.
  - `FixCoach.rewrite(post, answers, options?: { channels, voice, facts })`. The options
    object replaces the trailing positional parameters. There is one caller (the route),
    and future options (source chips in spec 003) go in without another signature change.
  - Sources become `[post, ...answers, ...facts.map(f => f.text)]`.
- **Consequences**:
  - Requests without facts produce today's prompt byte for byte.
  - Responses state whether facts were used.
  - The route call site changes in one place.

### ADR-006: UI is two components in a new `features/vault`, composed by `RedPenFlow`

- **Context**:
  - Saving must take one tap after a rewrite (FR-001).
  - The vault must be viewable without a paywall (MUST NOT).
  - `RedPenFlow` is already 300 lines.
- **Decision**:
  - `features/vault/useFactVault.ts` is the hook: state plus `saveAnswers`, `edit`,
    `remove`, `exportFile` and `importFile`.
  - `components/VaultSavePrompt.tsx` sits under `RewriteResult`. It shows "Keep these
    answers for next week?" with one button, then the result line:
    - "Saved N facts."
    - "Already in your vault."
    - the paywall count
    - the "kept for this visit only" note
  - `components/VaultSheet.tsx` is a "Your facts (N)" disclosure, shown whenever the vault
    has facts or a rewrite exists, placed above the reset link. It holds the list with each
    fact's question, inline edit, delete, export and import.
  - Copy goes in `features/vault/copy.ts`.
  - The vault paywall is a small notice inside `VaultSavePrompt` or `VaultSheet`: the count
    not kept, a link to `/pricing`, and a line about using a code on the next rewrite. It
    is not the fix `Paywall`, whose button retries a rewrite.
  - `RedPenFlow` passes the vault's selected facts into `rewritePost` and renders the two
    components. It gains no vault logic of its own.
- **Consequences**:
  - The flow reducer doesn't change, because vault state is separate from flow state.
  - Changes to `RedPenFlow` are limited to wiring.

### ADR-007: All-or-nothing import, nothing cut silently

- **Context**:
  - A bad file must change nothing (FR-009).
  - Over-long text must be refused, not cut (edge case, MUST NOT).
- **Decision**:
  - `parseVaultFile` returns either `{ facts }` or `{ problem }`.
  - Any invalid fact, a wrong header or a file over 1 MB produces a `problem`, and the
    vault doesn't change.
  - Valid files go through `addFacts`, which dedupes and applies the limit, with fresh ids
    (contracts/vault-file.md).
- **Consequences**:
  - A hand-edited file with one broken fact is rejected as a whole, with a clear message.
    That is acceptable for a backup format.

## Project Structure

### Documentation (this feature)

```text
specs/001-fact-vault/
├── spec.md
├── plan.md                 # this file
├── research.md             # Phase 0
├── data-model.md           # Phase 1
├── quickstart.md           # Phase 1
├── contracts/api.md        # Phase 1: rewrite request change
├── contracts/vault-file.md # Phase 1: export file format
├── checklists/requirements.md
└── tasks.md                # Phase 3 (/speckit-tasks, not created here)
```

### Source Code

```text
frontend/
├── lib/vault/
│   ├── vault.ts            # NEW types, VAULT_LIMITS, parseVault, factKey, factsFromAnswers, addFacts, editFact, deleteFact
│   ├── select.ts           # NEW selectFacts (FR-006), toRewriteFacts
│   ├── file.ts             # NEW buildVaultFile, parseVaultFile, exportFileName
│   └── vault.test.ts       # NEW
├── lib/prompts/vault.ts    # NEW VAULT_PROMPT_VERSION, buildFactsSection
├── lib/prompts/fix.ts      # facts param; rewritePromptVersion({ voiced, withFacts })
├── lib/fix/schema.ts       # rewriteFactSchema, facts ≤ 12 on fixRewriteRequestSchema
├── lib/fix/coach.ts        # rewrite(post, answers, { channels, voice, facts }); facts in sources
├── lib/fix/fix.test.ts     # facts in prompt; fact numbers not flagged
├── app/api/fix/rewrite/route.ts   # free cut to 10; pass facts; prompt version
├── features/vault/
│   ├── copy.ts             # NEW
│   ├── useFactVault.ts     # NEW hook (LocalJsonStore, Date, crypto.randomUUID)
│   └── components/
│       ├── VaultSavePrompt.tsx   # NEW
│       └── VaultSheet.tsx        # NEW
├── features/redpen/components/RedPenFlow.tsx   # wiring only
└── package.json            # add lib/vault/vault.test.ts to `test`
```

**Structure Decision**: this stays in the existing single `frontend/` web app.
- `lib/vault` is a new pure module beside `lib/voice` and `lib/gate`.
- `features/vault` mirrors `features/voice`.
- The rewrite route remains the only composition root on the server.

## Complexity Tracking

No constitution violations to justify.
