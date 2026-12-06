# Agent workflow: how we ship faster without shipping slop

Adapted from Lauren Tan's (poteto) talks and posts on running thousands of agent PRs a
month (summaries: redreamality.com "Trust First, Then Parallel", teamday.ai "11,000 Agent PRs
a Month"). The numbers are hers. What we copy is the method:

> Trust first, then parallel. Automating a loop that produces slop only produces more slop.

## 1. The ladder (climb in order, don't skip)

| Rung | What it means here | Status |
|---|---|---|
| 1. Green CI | Every PR shows a red or green answer we believe | lint, typecheck, tests, PR title: on |
| 2. Rules are checks | A rule that matters lives in lint, types or CI, not only in CLAUDE.md | started (see §2) |
| 3. Agents verify themselves | Each feature has a script that drives the real app and leaves evidence | next |
| 4. Small PRs, fresh reviewer | One story per PR; a second agent reviews with no writing context | partly (SDD tasks) |
| 5. Parallel | Independent stories in separate worktrees at once | only after 1–4 |

Running more agents before rungs 1–3 are solid makes more work to check, not more shipped.

## 2. Every correction becomes a check

When a review comment, CI failure or our own slip shows a mistake that can repeat:

1. Second time it happens, it gets a check (lint rule, type, test, CI step). Once is a note.
2. The check must fail on the real past mistake before it counts (bad case + good case).
3. Fix order, strongest first: architecture/types → lint and CI → skills/prompts → prose rules.
   A line in CLAUDE.md is the weakest fix.
4. When an old bad pattern exists, delete it, then add the rule. Agents copy what is there.

Checks in place:

| Rule | Enforced by |
|---|---|
| `lib/` is the pure core: no React, Next, `features/`, `app/` or `components/` imports | `.eslintrc.json` `no-restricted-imports` (bad case verified) |
| PR titles are Conventional Commits, at most 72 characters | CI job `PR Title` |
| Types and tests pass | CI `Lint Frontend` (typecheck), `Test Frontend` |

Candidates, add when the mistake repeats: UI strings outside `copy.ts`, prompts outside
`lib/prompts/`, commit-title length as a local hook.

## 3. Review evidence, not diffs

Each PR says how it was verified with real output: test counts, a browser run, screenshots
at 1440 and 390. The founder reads the evidence; the diff is for the reviewing agent.

## 4. What stays human

Product decisions, copy the user reads, spec approval per phase, anything public (push,
deploy, posts, payments). Speed comes from removing waiting and re-work, not these.
