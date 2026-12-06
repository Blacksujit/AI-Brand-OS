# API Contract Changes: Junk Filter

**Feature**: [spec.md](./spec.md). Only the changes are listed; everything else in each
response stays as it is today. Length validation (400) still runs first.

## Shared refusal body (all three routes)

`HTTP 422`

```json
{ "error": "not_a_post", "reason": "gibberish", "message": "This doesn't read as words. Paste the text of a post." }
```

- `reason` is one of the `RefusalReason` values (data-model.md); `message` is that reason's
  copy. Clients that only read `message` (all of today's) show it unchanged.
- Returned before any model call, quota check, access-code check or quota charge.
- 422 is new for these routes, so it cannot be mistaken for the paywall (402) or a bad access
  code (400), which `opensPaywall` keys on.

## POST /api/roast

| Verdict | Response |
|---|---|
| `post` | `200`, today's body plus `"scored": true` |
| `not-english` | `200`, `{ "scored": false, "reason": "not-english", "message": "The score reads English only, so we can't score this one. You can still get questions and a rewrite." }` — no score, band, signals, roast or share token; no model call; roast quota untouched |
| `refused` | `422` shared refusal body |

`RoastResponse` becomes a union on `scored` so the client cannot read a score that isn't
there.

## POST /api/fix/questions

| Verdict | Response |
|---|---|
| `post`, `not-english` | today's `200` body |
| `refused` | `422` shared refusal body |

## POST /api/fix/rewrite

| Verdict | Response |
|---|---|
| `post` | today's `200` body |
| `not-english` | today's `200` body, but `before` and `after` are `null` (no false 0 → 0); quota charged as today |
| `refused` | `422` shared refusal body; no fix used |

`FixRewriteResponse.before` / `.after` become `number | null`.

## Log line

On a refusal, one line: `[gate] refused route=<roast|questions|rewrite> reason=<reason>`.
Never the text, never the IP.
