# 033 Client workspaces ("Writing for")

Status: approved by founder 2026-12-18 (picked over post history, TTFB and accounts).

## Problem
Facts, voice and drafts live under one key per browser. In founder-run concierge sessions (docs/gtm/14 sec 6) and for ghostwriters, one browser writes for several people, so client A's facts would reach client B's rewrite.

## Requirements
- R1 A "Writing for" list on `/try` and `/brief`. "Me" is always first and can't be removed.
- R2 Each person has their own vault, voice, `/try` draft and brief draft. Nothing is shared between people.
- R3 "Me" keeps the keys used before this change: existing users' data is untouched, no migration.
- R4 Switching reloads the page, so no mounted hook keeps the previous person's data.
- R5 Removing a person (with a confirm) deletes their vault, voice and this tab's drafts.
- R6 Adding needs an access code; anyone who already has people can switch and remove.
- R7 Names: tidied, 1-40 chars, unique ignoring case; at most 25 people. Ids are `p-<uuid>`; stored data is validated and falls back to "Me".
- R8 A client's fact export is named `plainspoke-facts-<name>-<date>.json`.

## Design
`lib/people/people.ts` (pure, tested) holds the list and `personKey(base, id)`. `features/people/activeKey.ts` gives hooks the active person's key once on mount. `usePeople` adds, switches and removes; per-person stores are listed there so Remove clears them all.

## Done when
Tests pass (people, flow key isolation, export name). Browser check: add, draft kept per person, switch back, remove clears only that person, no bar without a code, no console errors.
