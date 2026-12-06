# Contract: `POST /api/fix/rewrite` (changed)

**Feature**: `001-fact-vault` | **Plan**: [../plan.md](../plan.md)

Only the additions are listed. Every other field, status code and the spec 002 gate are
unchanged. A request without `facts` behaves exactly as today (US2 #3).

## Request

```jsonc
{
  "post": "…",
  "answers": [ /* unchanged: FixAnswer[], max 3, at least one non-empty */ ],
  "accessCode": "…",          // optional, unchanged
  "voice": { /* optional, unchanged */ },
  "facts": [                  // NEW, optional, 0–12 items
    { "text": "Cut onboarding from 14 days to 4 for a fintech client", "question": "What changed for them?" }
  ]
}
```

| Field | Rule | On violation |
|---|---|---|
| `facts` | array, at most 12 (`VAULT_LIMITS.perRequest`) | 400 `validation`: "Too many saved facts in one rewrite." |
| `facts[].text` | trimmed, 1–400 chars | 400 `validation` |
| `facts[].question` | trimmed, 1–300 chars | 400 `validation` |

## Server behaviour

Steps run in this order:

1. Validate the schema.
2. Gate the post (spec 002).
3. Check the access code and the quota.
4. **Free allowance (FR-011)**: if the access code is not `valid`, keep only the first 10
   facts (`VAULT_LIMITS.freeFacts`) and drop the rest silently. The browser sends them
   ranked, so the 10 kept are the best matches.
5. Pass the facts to `FixCoach.rewrite` in its `facts` option.
   - The prompt adds a `## The author's saved facts` section.
   - Fact texts are added to the sources for `unsupportedNumbers`, so no number from a sent
     fact is flagged (FR-007).

Facts are never logged, stored or echoed back (spec MUST NOT).

## Response

The response shape is unchanged. `promptVersion` gains `+vault-1` when at least one fact was
used (Constitution III), for example `fix-1+vault-1` or `fix-1+voice-1+vault-1`.

## Examples

| Case | Result |
|---|---|
| no `facts` | identical to today; `promptVersion` has no `+vault` |
| 3 facts, free | 200, all 3 used |
| 12 facts, no code | 200, first 10 used |
| 12 facts, valid code | 200, all 12 used |
| 13 facts | 400 `validation` |
| fact `text` is 401 chars | 400 `validation` |
| rewrite uses "14 days" from a fact | `unsupported` does not include "14" |
| junk post with facts | 422 `not_a_post` (gate first, facts ignored) |
