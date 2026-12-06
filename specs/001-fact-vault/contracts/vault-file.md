# Contract: vault export file

**Feature**: `001-fact-vault` | **Plan**: [../plan.md](../plan.md)

The only file Plainspoke writes for a user to keep. Export writes it and import reads it back
(US4, FR-008, FR-009).

## Name and type

`plainspoke-facts-YYYY-MM-DD.json` (the local date), `application/json`, UTF-8, pretty-printed
with 2-space indents so a person can read it.

## Shape (version 1)

```json
{
  "app": "plainspoke",
  "kind": "fact-vault",
  "version": 1,
  "exportedAt": "2026-12-06T10:15:00.000Z",
  "facts": [
    {
      "id": "6f1c…",
      "text": "Cut onboarding from 14 days to 4 for a fintech client",
      "question": "What changed for them?",
      "givenAt": "2026-12-01T09:00:00.000Z"
    }
  ]
}
```

## Import rules

All-or-nothing: if any check fails, the vault does not change and the user sees "We couldn't
read that file. Use a file you exported from Plainspoke."

| Check | Rule |
|---|---|
| size | ≤ 1,000,000 bytes, checked before reading |
| JSON | parses |
| header | `app === "plainspoke"`, `kind === "fact-vault"`, `version === 1` |
| `facts` | array (may be empty) |
| each fact | `text` 1–400 chars, `question` 1–300 chars after trimming. `givenAt` must be a valid date. `id` is optional and ignored. |

When the file is valid:

1. Each fact gets a fresh `id`, so imported facts never collide with ids already in the vault.
2. Duplicates by `factKey` are skipped: those already in the vault, and repeats within the
   file (US4 #4).
3. Free users: facts are added in file order until the vault holds 10. The rest are counted
   as not imported, and the vault paywall states that count (FR-010).
4. The confirmation line reports how many facts were added and how many duplicates were
   skipped.

Older or newer `version` values are rejected until a later version defines a migration. That
is the extension point.
