# Duo loop

A director model (Command Code, DeepSeek V4 Flash by default) plans and reviews. Claude Code builds.
They loop until the goal is done or something needs you. Design: `docs/agents/01_DUO_LOOP_SPEC.md`.

## Run
```bash
# from the repo root
node scripts/duo/duo.mjs --goal "Get the first paying Pro user: ..."   # or write .duo/GOAL.md first
node scripts/duo/duo.mjs --resume                                       # continue after it stops
node scripts/duo/duo.mjs --resume --max-iterations 20 --max-hours 8
```
Stop any time with Ctrl+C, or create `.duo/STOP` to stop after the current step.

## When it stops
Read `.duo/INBOX.md`. It says why it stopped and what you need to do (push, deploy prod, set a Dodo link, answer a
question). Do it, then `--resume`.

- `.duo/log.ndjson`: every event. `.duo/transcripts/`: every prompt and reply in full.
- `claude --resume <session>` (session ids are in the log) opens any builder step to inspect it.

## What it can and can't do
- It can plan, code, test, commit locally, and make **preview** deploys (done by the script, never `--prod`).
- It can't push, deploy prod, change env vars, publish or post. The builder is denied those commands in Bash and
  PowerShell, runs in auto mode, and the script stops if `origin` moves.

## Settings
`config.json`: director models (first one that isn't over its usage limit wins; the `:free` ones are fallbacks),
builder model (`null` = your Claude Code default), time and step limits. Prompts are in `prompts/`.

Tests: `node --test scripts/duo/protocol.test.mjs`
