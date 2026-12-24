# Quickstart: validating Source per Sentence

**Feature**: [spec.md](./spec.md) · contract: [contracts/api.md](./contracts/api.md) ·
model: [data-model.md](./data-model.md)

## 1. Unit tests (no server, no model)

```bash
cd frontend
node --import ./test/alias.mjs --test lib/sources/sources.test.ts  # split, words, names, attribution, fixtures, timing
node --import ./test/alias.mjs --test lib/fix/fix.test.ts          # names retry, outcome fields, fix-2
node --import ./test/alias.mjs --test lib/roast/roast.test.ts      # score parity
npm test && npm run lint && NODE_OPTIONS=--max-old-space-size=3072 npx tsc --noEmit
```

Expected results:
- Fixture rates printed and passing: invented names and numbers flagged 100%, their sentences
  red 100% (SC-001); copied or reworded sentences red 0 (SC-002); correct chip ≥ 90% (SC-003).
- Names: "Ana's" matches "Ana"; "Anna" vs "Ana" is flagged; "Today", "I", "Monday", "AI",
  "LinkedIn" are not names; Hindi text gives no names (FR-006, FR-012).
- Coach with a mocked model: a first draft naming "Brightdesk" leads to exactly one retry whose
  prompt contains "Brightdesk"; if the retry still names it, `unsupported` has it (US3 #1, #2). A
  name invented only in the X version is flagged too (US3 #5). A failed first draft still means no
  retry (FR-011).
- Timing: 3,000-char rewrite against full sources, fastest batch under 100 ms (SC-004; design goal 10 ms).
- Same text through both request schemas gives the same `slopReport` score (SC-006).

## 2. Route (local dev on :3125, real model key)

| Request | Expected |
|---|---|
| a real post + 2 answers, no facts, no voice | 200; every sentence in `sentences`; `promptVersion` `fix-2`; fields from before unchanged (FR-013) |
| same + 2 facts, one with "14 days" | sentence using it has a `fact` source with that index |
| roast the original post, then the returned `post` | roast scores equal `before` and `after` (SC-006) |
| junk post | 422 `not_a_post`, no `sentences` |

Save 4 of these real responses (post, answers, facts, rewrite) as fixtures for R6, with the
expected values filled in by reading them, not by copying the output.

## 3. UI (deploy preview, Playwright at 1440 and 390 wide)

APIs mocked with `page.route` where a fixed rewrite is needed; one real run at each width.

1. Rewrite with 2 answers → a row per sentence; answer chip opens "You were asked: …" by tap and
   by keyboard (US1 #1, #2).
2. Rewrite using a saved fact → chip "from your facts, <date>" matching the vault (US1 #3).
3. Mocked rewrite with an invented name and number → that row red with both underlined; "check
   these" lists both; summary says "1 sentence to check" (US2 #1, US3 #2).
4. Mocked rewrite fully sourced → no red, line "Every sentence was traced to your words." (US2 #3).
5. Rewrite naming "Ana at Brightdesk" → "Contains a name: Ana, Brightdesk. OK to publish?" above
   Post; Post opens LinkedIn and Copy copies without touching the note (US4).
6. Edit the rewrite → the edited line shows; chips unchanged (FR-009).
7. Free browser (no code) sees all of the above (FR-010).
8. No horizontal overflow and no console errors at 390; finding the red rows takes under 10 s
   (SC-007).
