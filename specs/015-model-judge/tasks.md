# Tasks: 015 Model Judge

Gate: T001-T004 must pass the spec's success criteria before T005+ touch the UI.

## Phase 1 - Measure (no product change)
- [x] T001 Label template: `eval/posts.json` schema + `eval/README.md` (how to label: generic/mixed/specific + struck spans). Founder labels ~20 of own posts; I add ~25 public ones. Done: eval/posts.json + eval/README.md; 30 posts labelled. Founder spot-check of 20 labels still open (029 S8).
- [x] T002 `lib/judge/spans.ts` + tests: verbatim check, offsets, drops invented spans. Done: lib/judge/spans.ts
- [x] T003 `lib/prompts/judge.ts` + `lib/judge/judge.ts` + tests with a fake LlmClient (valid, bad JSON, invented span, timeout). Done: lib/prompts/judge.ts, lib/judge/judge.ts + judge.test.ts
- [x] T004 `eval/run.ts` (`npm run eval`): rules vs judge, agreement, span precision/recall, 3-run label flips. Records model, prompt version, temperature. GATE: judge >= rules + 15 pts, flips <= 1 in 10. Done: Gate passed 12-10: judge 67% vs rules 17% agreement, 3% label flips, 0 failed reads (commit 0aceff1).

## Phase 2 - Fix what is wrong now (independent of the gate)
- [x] T005 `#1` bug: hashtag regex needs a letter (`/#[A-Za-z]\w*/g`); test `#1`, `#2024`, `#AI`; check no other signal changes (run existing genericness tests). Done: lib/voice/genericness.ts uses /#[A-Za-z]\w*/g
- [x] T006 Roast route: replace `fallback` with `rules-only`, add `retryable`, release quota on every failure path, log reason (no post text). Tests through the route with a failing LlmClient. Done: app/api/roast/route.ts: rules-only, retryable, quota released
- [x] T007 Client: show "Quick check only. The editor is busy." + Retry; remove canned fallback roast from scoring UI. Done: features/roast/copy.ts

## Phase 3 - Ship the judge (only if the gate passes)
- [x] T008 `lib/judge/merge.ts` + tests: model + rule spans, origin tags, vault facts never struck. Done: lib/judge/merge.ts + merge.test.ts
- [x] T009 Wire judge into `/api/roast` behind `JUDGE_ENABLED`; backup client Gemini -> Groq. Done: commit c78ddbd; JUDGE_ENABLED=false turns it off
- [x] T010 Red-pen markup uses merged spans; "common phrase" vs model reason shown. Done: RoastCard uses merged spans (c78ddbd)
- [x] T011 Browser check at 390 and 1440: slow model, down model, `#1` post, not-English post. Done 12-15 on staging (029 S4 + S5): not-English and 1440 in S4; down model (mocked rules-only, retryable) shows "Quick check only. The editor is busy." + Try again; slow model (mocked 8 s) shows the reading steps, then the full roast; `#1`, `#2024` give no signal from the real server.

## Phase 4 - Checks
- [x] T012 Quota store across restarts / instances: read `quotaStore.ts`, test with Upstash env on and off; report only. Done: Superseded by spec 009: counts live in Upstash with a memory fallback (quotaStore.ts).
- [x] T013 Update README/DESIGN.md copy; full gates: npm test, tsc, lint, next build. Done 12-15 in 029 S5: README score, fallback and promise sections now describe the judge; DESIGN.md needed no change.

Not covered: learning from edits (013), voice, vault.
