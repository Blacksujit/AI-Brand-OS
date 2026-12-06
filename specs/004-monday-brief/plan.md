# Implementation Plan: Monday Brief

**Branch**: `004-monday-brief` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

A `/brief` page asks three questions picked from a fixed bank, and `POST /api/brief` turns the
answers into one post. The draft, check, retry and attribute loop is the one "Fix it" already
runs, pulled out of `FixCoach` so both use it. No new dependency, storage or provider.

```
/brief (features/brief) ── pickBriefQuestions(vault) ── three questions, no request
   │  {answers:[{id,answer}], accessCode, voice?, facts?}
   ▼
POST /api/brief ── schema ── BriefService: code → gate + thin → quota → BriefCoach → charge
                                                                        │
                                        writeGrounded (shared with FixCoach): draft, check, retry once
```

## Technical Context

TypeScript strict, Next.js app router, `node --test`, Gemini through the existing `LlmClient`.
Two calls of 14 s at most fit the route's 30 s, as in the rewrite route. The request is bounded:
3 answers of 400 characters, 12 facts, 3 example posts.

## Constitution Check

| Principle | How the plan complies |
|---|---|
| I. Spec before code | These documents are committed first. Approval is delegated for the night run. |
| II. Single responsibility, DI | Picking, writing and deciding are separate; the service gets its quota, model and lexicon passed in. No copy of the retry loop (ADR-001). |
| III. Prompts are data | `lib/prompts/brief.ts`, `BRIEF_PROMPT_VERSION`, echoed in the response. |
| IV. Pure, tested core | Everything in `lib/brief` runs under `node --test` with a fake model. |
| V. Honest by design | Same source checks as spec 003, with no post and no questions as sources. |
| VI. Typed code | strict `tsc`. |
| Free vs Pro on the server | ADR-003. |

## Architecture Decisions

### ADR-001: One grounded-writing loop, shared

- **Context**: The brief needs what `FixCoach.rewrite` does after building its prompt: at most two
  calls, number, name, paragraph and voice checks, channel fitting, attribution.
- **Decision**: Move that to `lib/fix/grounded.ts` as `writeGrounded({ draft, sources, channels,
  voice, lexicon })`. `FixCoach.rewrite` and `BriefCoach.write` each supply labelled sources and a
  function that gets raw model text for a list of problems.
- **Rejected**: passing the joined answers to `FixCoach` as a "post". Its prompt says to keep the
  original's length and claims, and every chip would say "from your post".
- **Consequence**: the existing fix tests must pass unedited; they prove the free flow is the same.

### ADR-002: A fixed question bank, picked from vault history

- **Context**: Questions should not repeat each week (research #14), and a model call to write them
  adds cost, delay and a failure before the user has typed anything.
- **Decision**: Three kinds (story, proof, lesson), four questions each, in
  `lib/prompts/brief.ts`. `pickBriefQuestions(bank, facts)` takes, per kind, the first one with no
  saved answer, else the one answered longest ago. A saved fact already keeps its question text,
  so no new storage is needed.
- **Consequence**: someone who never saves answers sees the same three. Rewording a question makes
  it count as unanswered, which is harmless.

### ADR-003: The decision lives in `BriefService`, not in the route

- **Context**: Pro enforcement and "a failure is never charged" are the rules that matter most, and
  route files have no tests here.
- **Decision**: `lib/brief/service.ts` runs code, gate, thin, quota, write, charge and returns a
  status and body. The route only parses, composes and logs.
- **Order**: the code is checked first, so a request without Pro learns nothing else and costs
  nothing.

### ADR-004: One allowance for both routes

- **Context**: The rewrite route builds its own in-memory `QuotaGuard`. A second one would give
  every code 200 fixes plus 200 briefs.
- **Decision**: `app/api/_shared/fixQuota.ts` holds one guard on `globalThis`, because Next may load
  a shared module once per route bundle. Both routes use it.
- **Consequence**: the known limit stays: counts are per server instance and reset on deploy.

### ADR-005: The browser sends question ids, not question text

- **Decision**: `answers: [{ id, answer }]`. The server finds the question in the bank; an unknown
  or repeated id is a 400. Only the answers are free text from the client.

### ADR-006: Reuse the result screen

- **Decision**: The response has the shape of a rewrite with `before: null`. `RewriteResult` takes
  optional copy (title, "check these" text) and shows the score alone when there is no "before".
  `Paywall` takes optional copy. `SentenceSources` and the vault save need only `ask` and `answer`,
  so their prop types narrow to that. Defaults keep the home page as it is.

### ADR-007: A watch list for invented drama

- **Context**: Real runs passed the number and name checks and still added things: "I lost the pitch
  because…", "the projector died right when I started", "only 3 customers". Prompt rules alone did not
  stop it (about one run in three), and quoting the bad phrase in the prompt made it more common.
- **Decision**: `BRIEF_WATCHED_PHRASES` in the prompt file. `writeGrounded` takes an optional
  `watched` list; a phrase in the draft and in no source joins the one retry. "Fix it" passes none,
  so its behaviour and prompts stay the same. The brief also runs at temperature 0.3, not 0.6.
- **Guard**: if wording is the only problem and the second draft fails or is worse, the first is kept.
- **Consequence**: more briefs take the second call (about 3 s instead of 1.5 s). English only.

## Files

```
frontend/lib/brief/{questions,schema,coach,service,copy}.ts, brief.test.ts
frontend/lib/fix/grounded.ts              moved out of coach.ts
frontend/lib/prompts/brief.ts
frontend/app/api/brief/route.ts, app/api/_shared/fixQuota.ts
frontend/app/brief/page.tsx
frontend/features/brief/{api,copy}.ts, components/{BriefFlow,BriefQuestions}.tsx
```

Also: a header link, the Pro list and two FAQ answers on `/pricing`, and the README roadmap line.
