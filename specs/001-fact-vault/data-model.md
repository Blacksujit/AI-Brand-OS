# Data Model: Fact Vault

**Feature**: `001-fact-vault` | **Plan**: [plan.md](./plan.md)

Everything here lives in the user's browser. The server receives only `RewriteFact[]` inside
one rewrite request and keeps nothing.

## Fact (stored)

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique within the vault. Made by an injected `newId()` (`crypto.randomUUID` in the browser). Never shown. |
| `text` | string | The answer as given. Trimmed, 1–400 chars (`FIX_ANSWER_MAX`). Editable (US3). |
| `question` | string | The interview question it answered (`FixAnswer.ask`). Trimmed, 1–300 chars. Not editable. |
| `givenAt` | string | ISO-8601 time the answer was saved. Unchanged by an edit. Used for "newest first". |

- **Identity for duplicates**: `factKey(fact) = norm(question) + "\u0000" + norm(text)`, where
  `norm` trims, collapses whitespace and lowercases (research R3).
- **From an answer**: one `FixAnswer` with `answer.trim() !== ""` becomes one Fact, with
  `text = answer` and `question = ask`. Skipped questions make no fact (US1 #3).

## Vault (stored under localStorage `plainspoke-vault`)

```ts
interface Vault {
  version: 1;
  facts: Fact[];   // insertion order; display order is newest first
}
```

- **Load**: no stored value, damaged JSON, unknown `version`, or any invalid fact all give an
  empty vault (`{ version: 1, facts: [] }`) with no error shown. This is spec edge case 2.
  Unknown fields are dropped.
- **Save**: the whole vault is written. A refused write (`false`) keeps the vault in memory
  for this visit, and the UI shows the "kept for this visit only" note (FR-012).

### Operations (pure, `lib/vault/vault.ts`)

| Operation | Input | Result | Spec |
|---|---|---|---|
| `factsFromAnswers(answers, now, newId)` | `FixAnswer[]` | `Fact[]` for non-empty answers | FR-002, US1 #3 |
| `addFacts(vault, incoming, { limit })` | candidate facts | `{ vault, added, duplicates, notKept }`: duplicates skipped, then added in order up to `limit` | FR-004, FR-010 |
| `editFact(vault, id, text)` | new text | `{ vault } \| { problem: "empty" \| "tooLong" \| "missing" }` | FR-005, US3 #3 |
| `deleteFact(vault, id)` | id | vault without it | FR-005 |
| `parseVault(raw)` | unknown | `Vault \| null` | edge case 2 |

### Limits

| Name | Value | Where enforced |
|---|---|---|
| `VAULT_LIMITS.freeFacts` | 10 | browser on save and import (`addFacts` limit). Server cuts requests without a valid code to 10 (FR-011). |
| `VAULT_LIMITS.perRequest` | 12 | browser via `selectFacts`. Server rejects more than 12 with a 400 (schema). |
| `VAULT_LIMITS.textMax` | 400 (= `FIX_ANSWER_MAX`) | edit, import, server schema |
| `VAULT_LIMITS.questionMax` | 300 (= `fixAnswerSchema.ask` max) | import, server schema |
| `VAULT_LIMITS.fileBytesMax` | 1,000,000 | import, before reading the file |

## RewriteFact (sent with a rewrite)

```ts
interface RewriteFact { text: string; question: string }   // no id, no date
```

Made by `toRewriteFacts(selectFacts(vault.facts, post, 12, VOICE_STOPWORDS))` (research R2).
The request carries no ids or dates because the server needs neither.

## Vault export file

See [contracts/vault-file.md](./contracts/vault-file.md). It is a Vault plus `app`, `kind`
and `exportedAt`, and `parseVaultFile` checks all of them.

## UI state (in `useFactVault`, not stored)

| Field | Meaning |
|---|---|
| `facts` | current facts, newest first for display |
| `pro` | a saved access code is present (research R4) |
| `storageRefused` | the last write failed, so the "kept for this visit only" note shows |
| `lastSave` | `{ added, duplicates, notKept }` from the latest save or import, for the confirmation line and paywall count |
| `savedFor` | the rewrite result the prompt last saved, so the prompt shows "Saved" rather than asking again (US1 #4) |
