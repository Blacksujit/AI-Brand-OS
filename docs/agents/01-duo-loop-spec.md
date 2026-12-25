# Duo loop: a director model plans and reviews, Claude Code builds

Status: APPROVED by the founder (2026-12-05). Decisions: the loop codes freely and the founder gates releases;
it is a standalone script; the open-source play is a separate slop-linter package (docs/brand, later spec).

## 1. Requirements
- Replace the founder-in-the-loop prompting with a **director** model (Command Code, default
  `deepseek/deepseek-v4-flash`) that sets the next task, reviews the builder's brief, and sets the next task again.
- **Builder** = Claude Code headless (`claude -p`), which writes code, runs gates and commits locally.
- Runs unattended for hours, survives the chat window closing, and can be stopped at any time (Ctrl+C or `.duo/STOP`).
- **Release gates stay with the founder.** The loop never: pushes, deploys to production, changes env vars or
  payments, publishes packages, posts publicly, or touches GitHub settings. It stops and writes to the inbox instead.
- Zero new paid tools: Command Code's plan (falls back to its `:free` models on a usage-limit 429) plus Claude Code.
- Every step is auditable: one log line per event, full prompts and replies saved.

Non-goals: parallel builders, a UI, model fine-tuning.

## 2. Architecture
```
            goal (.duo/GOAL.md)
                  │
   ┌──────────────▼──────────────┐   directive JSON   ┌───────────────────────┐
   │ Director (commandcode -p,   │ ─────────────────▶ │ Builder (claude -p,   │
   │ plan mode = read-only repo) │ ◀───────────────── │ auto mode + denylist) │
   └──────────────▲──────────────┘    brief JSON      └──────────┬────────────┘
                  │                                              │ local commits only
            Orchestrator (scripts/duo/duo.mjs) — state, limits, gates, preview deploys, inbox
```
- **Orchestrator** (Node 24, no dependencies) owns the loop, the state, the limits and the gate checks.
- **Director** sees: goal, repo snapshot (branch, `git log -8`, `git status`), the last brief, the last 3 directives.
  It can read files (plan mode) but cannot edit. It replies with one fenced JSON directive.
- **Builder** gets a fresh session per task (the repo CLAUDE.md, memory and HANDOVER give it context), the directive
  and the rules. It replies with one fenced JSON brief.
- **Preview deploys** are done by the orchestrator itself (`vercel deploy --yes` from `frontend/`, never `--prod`), so
  the builder never needs the vercel CLI at all.

## 3. Low-level design
| Module | Responsibility |
|---|---|
| `scripts/duo/duo.mjs` | entry: args, main loop, stop conditions |
| `scripts/duo/lib/config.mjs` | load `config.json`, merge CLI flags |
| `scripts/duo/lib/agents.mjs` | `runDirector()`, `runBuilder()`: spawn CLIs, stdin prompt, parse JSON output |
| `scripts/duo/lib/protocol.mjs` | pure: `extractJsonBlock`, `parseDirective`, `parseBrief`, prompt rendering |
| `scripts/duo/lib/gates.mjs` | denylist for the builder, `remoteHead()` check, gate-denial detection |
| `scripts/duo/lib/state.mjs` | `.duo/` files: state.json, log.ndjson, INBOX.md, transcripts |
| `scripts/duo/prompts/{director,builder}.md` | prompt templates (`{{goal}}` style placeholders) — never inline |
| `scripts/duo/protocol.test.mjs` | node:test for the pure protocol module |

## 4. Protocol ("APIs")
Directive (director → orchestrator):
```json
{"status":"continue|preview|done|needs_founder",
 "task":"one focused task, imperative","acceptance":["checkable criteria"],
 "review":"verdict on the last brief","founder_question":"only when needs_founder"}
```
Brief (builder → orchestrator):
```json
{"result":"done|blocked|failed","summary":"what changed and why",
 "commands":[{"cmd":"npm test","outcome":"43/43 pass"}],"commit":"<hash>|null",
 "changed_files":["..."],"questions":["..."]}
```
`preview` = the orchestrator deploys a preview and gives the URL to the director next turn.

## 5. State (".duo/", gitignored — the "database")
- `GOAL.md`: the goal the founder writes (or `--goal "..."`).
- `state.json`: `{iteration, startedAt, remoteHeadAtStart, history:[{directive, brief, builderSession}]}`.
- `log.ndjson`: one event per line. `transcripts/NNN-{director,builder}.md`: full prompts and replies.
- `INBOX.md`: what the founder must do or answer when the loop stops. `STOP`: create it to stop after the current step.

## 6. Gates and safety (defense in depth)
1. Builder denylist (`--disallowedTools`) for **both** Bash and PowerShell: `git push`, `git reset --hard`,
   `git clean`, `git remote`, `vercel`, `npx vercel`, `gh`, `npm publish`. Tested 2026-12-05: a Bash-only deny was
   routed around through PowerShell; with both shells denied the push was blocked.
2. The builder runs in Claude Code **auto mode**, whose classifier also blocks prod deploys and risky actions.
   Bypass mode is not used (it was refused, correctly).
3. After every step the orchestrator compares `git ls-remote origin main` with the start value; any change → stop.
4. A permission denial on a gated command → stop and report it in INBOX.md (never retry around it).

## 7. Stop conditions
`done` · `needs_founder` · `--max-iterations` (default 12) · `--max-hours` (default 6) · 2 builder failures in a row
· 2 unparseable director replies in a row · remote moved · gate denial · `.duo/STOP` exists. A builder step is killed
after 40 min, a director step after 10 min.

## 8. Folder structure
```
scripts/duo/{duo.mjs, config.json, README.md, protocol.test.mjs, lib/*.mjs, prompts/*.md}
.duo/   (runtime, gitignored)
```

## 9. Plan
1. protocol.mjs + tests (pure) → 2. state/gates/config → 3. agents → 4. duo.mjs loop → 5. a dry run with a tiny goal
(`--max-iterations 1`) → 6. the founder starts the real goal.
