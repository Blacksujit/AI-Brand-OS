# Tasks: 015 Model Judge

Gate: T001-T004 must pass the spec's success criteria before T005+ touch the UI.

## Phase 1 - Measure (no product change)
- [ ] T001 Label template: `eval/posts.json` schema + `eval/README.md` (how to label: generic/mixed/specific + struck spans). Founder labels ~20 of own posts; I add ~25 public ones.
- [ ] T002 `lib/judge/spans.ts` + tests: verbatim check, offsets, drops invented spans.
- [ ] T003 `lib/prompts/judge.ts` + `lib/judge/judge.ts` + tests with a fake LlmClient (valid, bad JSON, invented span, timeout).
- [ ] T004 `eval/run.ts` (`npm run eval`): rules vs judge, agreement, span precision/recall, 3-run label flips. Records model, prompt version, temperature. GATE: judge >= rules + 15 pts, flips <= 1 in 10.

## Phase 2 - Fix what is wrong now (independent of the gate)
- [ ] T005 `#1` bug: hashtag regex needs a letter (`/#[A-Za-z]\w*/g`); test `#1`, `#2024`, `#AI`; check no other signal changes (run existing genericness tests).
- [ ] T006 Roast route: replace `fallback` with `rules-only`, add `retryable`, release quota on every failure path, log reason (no post text). Tests through the route with a failing LlmClient.
- [ ] T007 Client: show "Quick check only. The editor is busy." + Retry; remove canned fallback roast from scoring UI.

## Phase 3 - Ship the judge (only if the gate passes)
- [ ] T008 `lib/judge/merge.ts` + tests: model + rule spans, origin tags, vault facts never struck.
- [ ] T009 Wire judge into `/api/roast` behind `JUDGE_ENABLED`; backup client Gemini -> Groq.
- [ ] T010 Red-pen markup uses merged spans; "common phrase" vs model reason shown.
- [ ] T011 Browser check at 390 and 1440: slow model, down model, `#1` post, not-English post.

## Phase 4 - Checks
- [ ] T012 Quota store across restarts / instances: read `quotaStore.ts`, test with Upstash env on and off; report only.
- [ ] T013 Update README/DESIGN.md copy; full gates: npm test, tsc, lint, next build.

Not covered: learning from edits (013), voice, vault.
