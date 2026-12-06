# Implementation Plan: Junk Filter

**Branch**: `002-junk-filter` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-junk-filter/spec.md`

## Summary

Add a pure, rule-based gate (`lib/gate`) that gives every paste one verdict (`post`,
`not-english`, or `refused` with a reason) using text shape only: no model, no network.
The roast, questions and rewrite routes call it right after length validation and before any
model call or quota touch. Refusals return one 422 body with a reason and a plain message;
non-English posts get no score but keep questions and rewrite. Rules and word lists are data;
the 9 probe inputs and ≥ 10 real posts are fixture files the test suite runs.

## Technical Context

**Language/Version**: TypeScript (strict), Node 24, Next.js app router (existing)

**Primary Dependencies**: none new (zod and Next already present)

**Storage**: none (stateless; nothing about a paste is kept)

**Testing**: `node --test` on pure modules (existing `npm test`), `tsc`, Playwright on the
deploy preview

**Target Platform**: Netlify (Next.js server routes) + browser

**Project Type**: web application (`frontend/` holds UI and API routes)

**Performance Goals**: verdict for a 3,000-character paste well under 100 ms (SC-004)

**Constraints**: zero paid tools; no model call to classify; pasted text never logged

**Scale/Scope**: 3 routes, 1 new pure module, ~19 fixture files, 2 UI touch points

## Constitution Check

*GATE: checked before Phase 0 and again after Phase 1 design.*

| Principle | How the plan complies | Status |
|---|---|---|
| I. Spec before code | Spec approved with Q1/Q2 resolved; this plan stops for approval; tasks next | ✅ |
| II. Single responsibility, DI | `classify` only decides; routes only compose; copy only words; rules and words injected (ADR-001, ADR-002) | ✅ |
| III. Prompts are data | No prompts added or changed | ✅ n/a |
| IV. Pure, tested core | `lib/gate/classify.ts` pure, type-only `@/` imports; fixtures fail before the gate exists and pass after (ADR-006) | ✅ |
| V. Honest by design | Removes false 0 scores for junk and non-English, including the rewrite's before/after (ADR-004) | ✅ strengthens |
| VI. Typed code | `Verdict` and `RoastResponse` as discriminated unions; strict `tsc` | ✅ |
| Zero paid tools | Rules only, no service, no new dependency (ADR-001) | ✅ |
| Track A storage / stateless | Nothing stored; refusal not sticky | ✅ |
| Free vs Pro limits on server | Gate runs before quota on the server, so refusals can't spend quota (ADR-003) | ✅ |
| UI copy in `copy.ts` | Refusal messages in `lib/gate/copy.ts`; UI note in `features/redpen/copy.ts` (ADR-005) | ✅ |

**Spec compliance**

| Spec item | Where it is met |
|---|---|
| FR-001 gate on all 3 steps, before model and quota | ADR-003, contracts/api.md |
| FR-002 one verdict, fixed reasons | data-model.md `Verdict`, `RefusalReason` |
| FR-003 deterministic, no network, fast | ADR-001 (pure function), quickstart §1 timing test |
| FR-004 unsure → post | ADR-002 (two-signal rules, research R2 margins) |
| FR-005 one line, no score/card/share | contracts (422 body, `scored:false`), ADR-004 UI |
| FR-006 questions/rewrite refuse the same way | contracts/api.md |
| FR-007 no model call, no quota | ADR-003 (gate before quota and LLM) |
| FR-008 English-only note, questions + rewrite work | contracts (`scored:false`, rewrite `before/after: null`) |
| FR-009 messages as copy, product voice | ADR-005 |
| FR-010 fixtures + real posts in the suite | ADR-006, research R4 |
| FR-011 reason-only logging | ADR-007 |
| FR-012 English posts unchanged | `post` verdict path is today's code; real-post fixtures + existing tests |
| MUST NOT (model, score on junk, logging text, false refusals, sticky) | ADR-001, ADR-004, ADR-007, ADR-002, stateless gate |

**Conflicts found**: none. One spec detail made explicit (not a change): FR-008 says rewrite
"works as today", and the MUST NOT forbids any score on a non-English paste; the rewrite's
before/after scores are therefore `null` for non-English (ADR-004).

## Architecture Decisions

### ADR-001: Rule-based pure gate, no model

- **Context**: Junk must be refused before any model call (FR-001, FR-007), deterministically
  (FR-003), at zero cost. The probe shows every junk input is separable by text shape
  (research R2).
- **Decision**: `lib/gate/classify.ts` exports `classifyPost(text, rules, words): Verdict`,
  a pure function with only type imports. Rules run in a fixed order and the first hit wins:
  `no-words` → `repetition` → `bare-link` → `code` → `not-english` → `gibberish` → `abuse`
  → `post`. Script check comes before the English-word rules so Hindi is never called
  gibberish; abuse runs last so it only sees English text.
- **Consequences**: free, instant, testable in milliseconds. Clever abuse and romanised
  non-English text will get through as posts, which the spec accepts (FR-004 bias). A future
  rule (e.g. "nothing to fix") is one more step in the list.

### ADR-002: Thresholds and word lists are injected data

- **Context**: Thresholds will need tuning as real users paste things we didn't foresee;
  tuning must not touch logic.
- **Decision**: `GateRules` (`lib/gate/rules.ts`) and `GateWords` (`lib/gate/words.ts`) are
  plain data, passed in. `lib/gate/defaults.ts` composes the real ones, including
  `common = function words ∪ VOICE_STOPWORDS` (research R3), the same pattern as
  `DEFAULT_VOICE_METRICS`. Gibberish needs two signals (few common words **and** few
  pronounceable tokens), because a short real post has zero common words.
- **Consequences**: a tuning change is a one-line data edit pinned by fixtures. No duplicated
  word list. The abuse list is kept short and whole-word only to avoid refusing real posts.

### ADR-003: Server-side gate first in each route; no client pre-check

- **Context**: Quota and model calls happen on the server; a browser-only check can be
  skipped by calling the API directly.
- **Decision**: each route calls the gate right after schema validation and before
  `scoreGenericness`, access-code checks, quota and the LLM. One small route helper
  (`app/api/_shared/gateResponse.ts`; it imports next/server, so it stays out of lib/) turns a refusal into the 422 body and the log line, so the
  three routes don't repeat it. No client pre-check in this feature.
- **Consequences**: one source of truth, one extra round trip for junk (cheap: no model).
  A client pre-check can be added later by calling the same pure function.

### ADR-004: Refusal is 422; non-English is an unscored 200

- **Context**: Today's clients show any error body's `message`; 400 and 402 already mean
  "bad access code" and "paywall" to `opensPaywall`. Non-English posts must show no score but
  still continue to questions.
- **Decision**: refusals return `422 { error: "not_a_post", reason, message }` on all three
  routes. Roast returns `200 { scored: false, reason: "not-english", message }` for
  non-English, and `RoastResponse` becomes a union on `scored`. Rewrite returns
  `before/after: null` for non-English. UI: the flow stores the unscored result so the
  "marked" phase (and the questions button) still opens, shows the note instead of
  `PenScore`, and `RewriteResult` hides the before/after row when null.
- **Consequences**: refusals need no new client error path (they show as today's `error`).
  The union forces every reader of `roast.score` to narrow (one place today:
  `RedPenFlow.tsx`), so a false 0 can't creep back. Small UI changes in 2 components and the
  reducer.

### ADR-005: Refusal copy lives with the gate

- **Context**: Messages are produced by server routes but shown by the UI; the constitution
  wants copy in a `copy.ts` next to its feature.
- **Decision**: `lib/gate/copy.ts` maps each `RefusalReason` (and `not-english`) to one
  message, typed as `Record<…, string>` so a missing message fails `tsc`. Draft wording is
  in contracts/api.md; final wording is agreed in review.
- **Consequences**: wording changes don't touch routes or rules; one place to review tone.

### ADR-006: Fixtures are files with `# Expect:` lines

- **Context**: The probe set is the regression suite (FR-010, CallSaathi lesson); it must be
  easy to add a case without editing code.
- **Decision**: `lib/gate/fixtures/*.txt`, first line `# Expect: <verdict>`, rest is the
  input byte for byte. `lib/gate/gate.test.ts` reads the folder and checks each file, plus
  focused unit tests per rule, a determinism test and a timing test.
- **Consequences**: adding a real-world miss is "drop a file in". The test suite gains one
  entry in `package.json`'s `test` script.

### ADR-007: Content-free logging

- **Context**: We need refusal counts per reason (FR-011) and must never keep pasted text.
- **Decision**: one `console.info` line, `[gate] refused route=… reason=…`, from the route
  helper. No text, no IP, no hash.
- **Consequences**: Netlify function logs give counts by reason; no personal data risk.

## Project Structure

### Documentation (this feature)

```text
specs/002-junk-filter/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/api.md     # Phase 1
├── checklists/requirements.md
└── tasks.md             # Phase 3 (/speckit-tasks, not created here)
```

### Source Code

```text
frontend/
├── lib/gate/
│   ├── classify.ts        # NEW pure classifyPost(text, rules, words) → Verdict; types
│   ├── rules.ts           # NEW GATE_RULES data (research R2 thresholds)
│   ├── words.ts           # NEW function words, insults, targets (data only)
│   ├── defaults.ts        # NEW composes rules + words (+ VOICE_STOPWORDS)
│   ├── copy.ts            # NEW reason → message
│   ├── gate.test.ts       # NEW rule tests + fixture runner
│   └── fixtures/*.txt     # NEW 9 probe + ≥10 real posts
├── app/api/_shared/gateResponse.ts  # NEW 422 body + log line for routes (next/server, not lib/)
├── lib/roast/schema.ts        # RoastResponse union on `scored`
├── lib/fix/schema.ts          # before/after: number | null
├── app/api/roast/route.ts     # gate first; unscored 200 for not-english
├── app/api/fix/questions/route.ts  # gate first
├── app/api/fix/rewrite/route.ts    # gate first; null scores for not-english
├── lib/flow/{types,reducer}.ts     # hold the unscored result; phase "marked"
├── features/redpen/components/RedPenFlow.tsx      # note instead of score
├── features/redpen/components/RewriteResult.tsx   # hide null before/after
├── features/redpen/copy.ts         # label for the English-only note, if any
└── package.json                    # add lib/gate/gate.test.ts to `test`
```

**Structure Decision**: existing single `frontend/` web app; the gate is a new pure module
beside `lib/roast` and `lib/fix`, wired in by the three route composition roots.

## Complexity Tracking

No constitution violations to justify.
