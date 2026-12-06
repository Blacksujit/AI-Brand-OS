# Quickstart: validating the Monday Brief

## 1. Unit tests

```bash
cd frontend
node --import ./test/alias.mjs --test lib/brief/brief.test.ts
node --import ./test/alias.mjs --test lib/fix/fix.test.ts   # unedited: the free flow is the same
npm test && npm run lint && NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit
```

## 2. Route (local dev on :3125)

| Request | Expected |
|---|---|
| no code / wrong code | 402 `pro` |
| valid code, 5 words | 422 `answers` |
| valid code, keyboard mash | 422 `answers` |
| valid code, 3 real answers | 200, `before` null, `remaining` one lower than before |
| then a rewrite with the same code | `remaining` one lower again: one shared allowance |

Read at least three real posts with different answers against SC-003: a full story, thin but
allowed answers, and one with a voice profile and saved facts.

## 3. UI (Playwright, 1440 and 390, local then deploy preview)

1. Arrive with no code: three questions, "Part of Pro", no Pro panel.
2. Type a few words: the button waits. Type enough and tap: the Pro panel opens, no request is
   sent, the answers stay.
3. Enter a code (mocked API): the post shows with sources, score, and X and Threads.
4. Mocked invented name: flagged in red and under "check these".
5. Mocked 503: the message shows and the answers stay.
6. Save the answers, start another: three different questions.
7. Home: roast → questions → rewrite still works, with before and after scores.
8. No overflow, no console errors.
