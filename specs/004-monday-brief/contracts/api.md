# Contract: `POST /api/brief` (new)

## Request

```jsonc
{
  "answers": [{ "id": "story-1", "answer": "…" }],  // 1–3, known distinct ids, answer ≤ 400 chars, may be ""
  "accessCode": "…",                                // needed in practice; absent → 402
  "voice": { },                                     // optional, as in /api/fix/rewrite
  "facts": [{ "text": "…", "question": "…" }]       // optional, ≤ 12
}
```

## Server order

1. Schema → 400.
2. Code missing, unknown or expired → 402 `pro`.
3. Fewer than 25 words in total → 422 `answers`.
4. Junk filter on the non-empty answers joined by line breaks → 422 `answers`.
5. Allowance used up → 402 `quota`.
6. No model key → 503 `unavailable`.
7. Write: at most two model calls. Failure → 503 `unavailable`; the message says so when the model was busy
   (waits: `docs/mvp/03_FIX_IT_SPEC.md`, "Busy model").
8. Charge one fix, then respond.

Nothing before step 8 changes the allowance.

## Response (200)

The `/api/fix/rewrite` response with these differences:

| Field | Value |
|---|---|
| `before` | always `null`: there was no draft to score |
| `after` | red-pen score of the post; `null` when the answers aren't in a script the score reads |
| `sentences[].sources` | `answer` (index into the request's `answers`) or `fact`; never `post` |
| `versions` / `locked` | X and Threads / `[]` |
| `promptVersion` | `brief-N[+voice-N][+vault-N]` |

## Errors

`{ "error": "validation" | "pro" | "quota" | "answers" | "unavailable", "message": "…" }`
