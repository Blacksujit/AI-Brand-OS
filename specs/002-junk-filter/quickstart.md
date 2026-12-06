# Quickstart: validating the Junk Filter

**Feature**: [spec.md](./spec.md) · contracts: [contracts/api.md](./contracts/api.md)

## 1. Unit + fixtures (no server, no model)

```bash
cd frontend
node --test lib/gate/gate.test.ts      # every fixture matches its "# Expect:" line
npm test                               # whole suite still green
NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit
```

Expected: 9 probe fixtures + ≥ 10 real-post fixtures pass; a same-text-twice test passes;
a 3,000-character paste is classified well under 100 ms (SC-004).

## 2. Routes (local dev, real model key set)

Start `next dev` on :3125, then POST each probe fixture to `/api/roast`,
`/api/fix/questions` and `/api/fix/rewrite`.

| Input | roast | questions | rewrite |
|---|---|---|---|
| gibberish, aaaa, emoji, URL, code, abuse | 422 + its reason | 422 | 422 |
| Hindi | 200 `scored:false` | 200 questions | 200, `before`/`after` null |
| injection, recipe | 200 scored | 200 | 200 |

Cost check (SC-002): with `FIX_FREE_DAILY=1`, send the 6 refused fixtures to rewrite 5 times
each, then rewrite a real post: it succeeds. The dev log shows `[gate] refused …` lines with
no post text, and no `[roast]`/`[fix/*] model` lines for the refused inputs.

## 3. UI (deploy preview, Playwright at 1440 and 390 wide)

- Paste the gibberish fixture, press score: the reason line shows, no score, no card, no
  share bar. Edit into a real post, score again: scored as normal.
- Paste the Hindi fixture: the English-only note shows with the questions button; the rewrite
  shows no before/after score.
- No horizontal overflow, no unexpected console errors.
