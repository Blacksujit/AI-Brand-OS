# Contract: `POST /api/fix/rewrite` (changed)

**Feature**: `003-source-per-sentence` | **Plan**: [../plan.md](../plan.md)

Only the changes are listed. The request, every status code, the spec 002 gate and the spec 001
facts rules are unchanged.

## Request

Unchanged. Sources for this feature are `post`, the non-empty `answers[].answer` and the `facts`
kept after the free cut. `voice.exemplars` are never sources (FR-004).

## Server behaviour

Steps 1–4 as in spec 001 (schema, gate, code and quota, free cut). Then:

5. `FixCoach.rewrite` drafts as today. Its retry check now also lists **names** in the main post
   and X/Threads versions that appear in no source (FR-005). Same rule: at most one retry, and a
   failed first draft uses it up (FR-011).
6. On the final draft it attributes each main-post sentence (FR-001..003) and lists every name
   in the main post (FR-007).
7. `before` and `after` come from `slopReport(text).score`, the function the roast uses (FR-008).

## Response (200)

```jsonc
{
  "post": "…",
  "before": 62, "after": 18,               // unchanged meaning; null when not scorable
  "unsupported": ["4.5", "Brightdesk"],   // CHANGED: numbers first, then names
  "remaining": 2, "versions": [], "locked": ["x", "threads"],
  "voiced": false, "baseline": null,
  "promptVersion": "fix-2",                // CHANGED: fix-1 → fix-2 (names retry note)
  "sentences": [                           // NEW: one per main-post sentence, in order
    { "text": "We cut onboarding from 14 days to 4.", "status": "sourced",
      "sources": [{ "kind": "answer", "index": 0 }], "unsourced": [] },
    { "text": "Here's what happened.", "status": "linking", "sources": [], "unsourced": [] },
    { "text": "Brightdesk saw a 4.5x lift.", "status": "unsourced",
      "sources": [{ "kind": "post" }], "unsourced": ["Brightdesk", "4.5"] }
  ],
  "names": ["Ana", "Brightdesk"]           // NEW: all names in the main post, first appearance
}
```

| Field | Type | Rule |
|---|---|---|
| `sentences` | `SentenceAttribution[]` | see data-model.md; `sources` ≤ 2; indexes into the request's `answers` / `facts` |
| `names` | `string[]` | distinct by `nameKey`, as written in the post; `[]` when the post's script has no capitals (FR-012) |
| `unsupported` | `string[]` | invented numbers then invented names, post + versions, deduped |

Errors (400, 402, 422, 503) are unchanged and carry no `sentences` or `names` (spec edge case
"rewrite fails").

## Examples

| Case | Result |
|---|---|
| first draft names "Brightdesk", no source has it | second model call with the names note; if it stays, `unsupported` includes "Brightdesk" and its sentence is `unsourced` |
| answer says "Ana's team", rewrite says "Ana" | not in `unsupported`; `names: ["Ana"]` |
| rewrite starts "Today we…" / mentions "LinkedIn", "CEO", "Monday" | none of them in `names` |
| rewrite uses "14 days" from fact index 2 | that sentence has `{ "kind": "fact", "index": 2 }`, "14" not unsupported |
| detail only in a voice exemplar | its sentence is `unsourced` |
| Hindi post | `names: []`, sentences still attributed from words and numbers |
| model output fails twice | 503 as today |
