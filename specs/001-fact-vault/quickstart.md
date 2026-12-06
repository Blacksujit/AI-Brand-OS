# Quickstart: validating the Fact Vault

**Feature**: [spec.md](./spec.md) · contracts: [contracts/api.md](./contracts/api.md),
[contracts/vault-file.md](./contracts/vault-file.md) · model: [data-model.md](./data-model.md)

## 1. Unit tests (no server, no model)

```bash
cd frontend
node --test lib/vault/vault.test.ts    # add, dedupe, limit, edit, delete, parse, select, file
node --test lib/fix/fix.test.ts        # coach: facts in prompt, fact numbers not flagged
npm test                               # whole suite still green
NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit
```

Expected results:
- 2 answers + 1 skipped makes 2 facts (US1 #3), and the same answers again add 0 (US1 #4).
- With 8 facts, saving 3 adds 2 and reports `notKept: 1` (US5 #1).
- An empty edit is refused (US3 #3).
- A damaged vault parses to empty.
- `selectFacts` on 15 facts returns the 12 with the most shared words, and ties go newest
  first (FR-006).
- A file with a bad header, an over-long fact or invalid JSON is rejected, and the vault is
  unchanged (US4 #3).
- In `FixCoach`, a draft using a fact's number has `unsupported: []` (SC-003).

## 2. Route (local dev, real model key set)

Start `next dev` on :3125 and POST to `/api/fix/rewrite`:

| Request | Expected |
|---|---|
| today's body, no `facts` | 200, same shape as before, `promptVersion` without `+vault` |
| + 2 facts, one containing "14 days" | 200, `promptVersion` ends `+vault-1`, `unsupported` has no "14" |
| + 13 facts | 400 `validation` |
| + 12 facts, no code | 200 (server uses 10; check with a unit test of the cut, not the log) |
| junk post + facts | 422 `not_a_post` |

## 3. UI (deploy preview, Playwright at 1440 and 390 wide)

1. **US1**: roast a post, answer 2 of 3 questions, rewrite. "Keep these answers for next
   week?" shows. Tap save: "Saved 2 facts." Reload: "Your facts (2)" lists both, each with
   its question. Rewrite again: the prompt says they're already saved, and no duplicates
   appear.
2. **US2**: with the facts saved, fix a new post on the same topic and watch the network
   request. `facts` carries them (≤ 12), and the rewrite flags no fact number.
3. **US3**: edit a fact, save, reload: the new text shows. Delete one and reload: it's gone,
   and the next request leaves it out. Clear a fact's text and save: refused with a message.
4. **US4**: export, which downloads `plainspoke-facts-<date>.json`. Delete all facts and
   import the file: every fact returns. Import it again: 0 added, duplicates skipped. Import
   a `.txt` renamed to `.json`: the "couldn't read" message shows and the vault is
   unchanged.
5. **US5**: as a free user with 8 facts, save 3 answers. The vault holds 10, and the
   paywall says 1 answer wasn't saved. Opening the vault never shows the paywall.
6. **Storage refused**: in a private window with storage blocked (or with a stubbed
   `setItem` that throws), save. The "kept for this visit only" note shows.
7. No horizontal overflow and no unexpected console errors at either width.
