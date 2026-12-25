# Tasks: Usage counts that last

**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Status**: approved by the founder 2026-12-08 (T003 to T016, no push)

"Founder" marks a step only the founder can do. In each code task the tests come first and must fail for the expected
reason before the code is written.

## 1. Setup

- [x] T001 **Founder**: free Upstash account, one Redis database (US East, Ohio if offered), eviction off, so counts
      are never dropped to free space. Warning emails go to an inbox that is read
- [x] T002 **Founder**: check that Cloudflare offers a request header rule for `sujit.top` on the current plan
      (Rules, then Transform Rules). Only look; don't create it yet
- [x] T003 Branch `009-usage-counts` from `origin/main`; record the green baseline (tests, lint, types, build)
- [x] T004 From the Netlify logs or a timed run, count rewrites that take 13 to 14 s and roast calls that take 7.5 to
      8.5 s. If more than 1 in 50, stop and revisit ADR-005

## 2. Core (no network)

- [x] T005 `lib/quota/keys.ts`: hashed keys and expiry times. Tests: no address or code appears in a key; the namespace
      and the UTC day separate counts; codes match in any letter case; codes with and without an end date
- [x] T006 `lib/http/clientIp.ts`: the three cases of ADR-003. Tests: made-up `x-forwarded-for` and `cf-connecting-ip`
      are ignored without the right secret; a wrong or different-length secret; IPv6 cut to /64, short forms and
      IPv4-mapped addresses included; missing headers; unchanged when `EDGE_SECRET` is empty
- [x] T007 `QuotaGuard.reserve` with `release()`, replacing `check` and `charge`. Tests: 10 at once with 1 left gives
      exactly 1; a refusal leaves the count unchanged; releasing twice gives back 1; today's limit, expiry and code
      tests still pass

## 3. Store

- [x] T008 `lib/quota/upstashStore.ts` over `fetch`, with a 1 s limit. Tests with a fake `fetch`: the exact commands; HTTP
      errors, an error inside a 200 answer, bad JSON and a timeout all throw; the token is in no error message
- [x] T009 `lib/quota/fallbackStore.ts`. Tests: store fails or hangs, memory counts; release goes to the store that
      reserved; a failed release doesn't fail the request; one log line with no address, code or key
- [x] T010 `app/api/_shared/quotaStore.ts`: builds the store from settings. Tests: all empty uses memory silently; some
      empty uses memory and logs which names are missing, never values

## 4. Routes

- [x] T011 Rewrite and brief use `reserve`, still on one shared allowance; release on every failure, including no
      model set up. AI call limit 13 s
- [x] T012 Roast and Studio the same, each with its own allowance. Roast AI call limit stays 8.5 s, route limit 22 s (ADR-005)
- [x] T013 Compare responses with `origin/main` for each outcome (written, used up, unknown code, expired code, AI
      failed, no model): same status and body (FR-002)

## 5. Text

- [x] T014 Privacy page: what is counted, scrambled addresses and codes, how long, and Upstash by name (FR-010). Check
      the FAQ and README for claims that are no longer true. **Founder** reads the wording
- [x] T015 `docs/gtm/08-beta-launch.md`: the settings table, how to roll back, and "test again after any Cloudflare
      change". Correct `docs/mvp/01-post-studio-spec.md`

## 6. Check on a preview

- [x] T016 Tests, lint, types, build; `/code-review` on the diff
- [x] T017 **Founder**: enter the preview settings in Netlify, for deploy previews only
- [x] T018 With the founder's OK: push, draft PR with `scripts/pr.sh`
- [x] T019 Real Upstash: a count survives a redeploy (SC-001); 10 at once with 1 left writes at most 1 (SC-003); added
      time measured (SC-006). Check in Upstash that keys are hashed, start with `preview:` and have an expiry
- [x] T020 Made-up addresses on the preview give 2, 1, 0, refused (SC-002). Also send a made-up
      `x-nf-client-connection-ip`. **If that works, stop: ADR-003 must change before merging**
- [x] T021 A wrong Upstash address and one that hangs: the rewrite is still written in time (SC-004)

## 7. Go live

- [x] T022 **Founder**: live settings in Netlify, without `EDGE_SECRET`
- [x] T023 With the founder's OK: merge. Then use one fix with a test code, redeploy, and see the count kept
- [x] T024 **Founder**: create the Cloudflare rule that sets `x-plainspoke-edge` on every request to
      `plainspoke.sujit.top`, then set `EDGE_SECRET` in Netlify and redeploy
- [x] T025 Made-up addresses on both live addresses, including a made-up `cf-connecting-ip` (SC-002). Two networks,
      such as home and mobile data, get separate allowances (SC-005). **If either fails, empty `EDGE_SECRET` and redeploy**
- [x] T026 Write the results here, with what was not tested

## Order

T001 and T002 don't block the code. T003 to T016 need no keys. T005, T006 and T008 don't depend on each other. T009 and
T010 need T008; T011 and T012 need T006, T007 and T010.

## Stop points if time runs out before 10 December

- After T023: paid counts are right. The free limit can still be skipped with a made-up address.
- After T025: both hold.

## Results so far (2026-12-08)

- Before the change, with 1 fix left and 10 rewrites at once through the real route handler, all 10 were written. Now 1 is.
- T013: 76 requests over the four routes, same status and body as `origin/main`. The model was faked.
- T014: the founder approved the privacy text on 2026-12-09.
- T016: 304/304 tests (271 before), lint, types, build. `/code-review` at low effort over the non-test frontend code: nothing found.
- T004, 100 single calls on the local key, 2026-12-08 evening, made-up posts, 20 s limit:
  - Rewrite (Pro size): 31 of 50 answered, median 7.0 s, 0 between 13 and 14 s. The 13 s limit is fine on this sample.
  - Roast: 27 of 50 answered, median 8.2 s, **5 between 7.5 and 8.5 s. Over 1 in 50, so ADR-005 must change for roasts.**
    Changed with the founder's approval: 8.5 s stays and the route's maxDuration goes from 20 to 22 s.
  - 42 of 100 failed: 503 or no answer in 20 s. Gemini was overloaded, so a calmer hour may look different.
- Rebased on PR #23 (Groq backup), rewrite budget now 27 s: 317/317 tests, lint, types, build. The T013 comparison was not
  run again. New test: a rewrite by Groq uses one fix, and none when both models refuse.
- T020, PR #25 preview with real Upstash: new made-up `x-forwarded-for`, `x-nf-client-connection-ip`, `cf-connecting-ip`
  and `x-plainspoke-edge` on each request gave 2, 1, 0, refused. ADR-003 holds for Netlify.
- T019, same preview: 10 at once with 1 left wrote exactly 1, and the count ended at 3. One key, `preview:fix:<hash>`,
  expiring in 48 h.
  - SC-001: with 3 of 3 used, the first rewrite after a new build (7fdc3a3) was refused. 44 refusals later the count was still 3.
  - SC-006: no measurable added time. 40 refusals (one use taken and given back) took 351 ms at the median and 405 ms at
    p90; 40 unknown codes, refused just before the store, took 354 and 413 ms. Both one at a time, on a warm server.
- T021, local production build with the real models (not on Netlify):
  - Address that doesn't exist: 3 rewrites written in 3.3 to 9.4 s, the 4th refused.
  - Store that never answers: 3 written in 2.0 to 13.3 s, the 4th refused after 1.0 s. Each request waits 1 s for the store.
  - Store that stops halfway through its answer: written in 2.0 s.
  - Store hangs and the model fails: 4 failures in a row used no fix.
  - Each failure logs one `[quota]` line, without the token. While the store is down, counts are per server.
- T002: Cloudflare offers the rule on the current plan.
- T023, live after the merge (986c504): a paid rewrite left 4 of 5, a free one left 2 of 3, and Upstash held one count for
  each. After a redeploy (61fa268) the test code went from 4 to 3 left.
- **T024 failed and was rolled back.** Cloudflare showed the rule as active, but requests through plainspoke.sujit.top
  arrived without the header, so visitors were counted by Cloudflare server. With the right header sent by hand they were
  counted correctly, so the Netlify value and the code are fine. `EDGE_SECRET` is empty on the live site again.
- Cause found 2026-12-14: the rule's match was `http.host eq " plainspoke.sujit.top"`, with a space before the host,
  so it matched no request. The match is now `http.host eq "plainspoke.sujit.top"`; the header value is unchanged.
  T024 is left open until `EDGE_SECRET` is set in Netlify again and T025 passes.
- T025: with `EDGE_SECRET` set, plainspoke.netlify.app gave 2, 1, 0, refused for made-up addresses. Two networks not tested.
- T024 done 2026-12-17: `EDGE_SECRET` rotated to a new value in the Cloudflare rule and in Netlify Production, live with
  the v1 release deploy (#81, 6b24462d, published 20:30Z).
- T025 passed 2026-12-17, 20:33-20:40Z, on that deploy, with curl and real rewrites:
  - plainspoke.sujit.top: made-up `x-forwarded-for`, `x-nf-client-connection-ip` and a wrong `x-plainspoke-edge`
    never reset the count (0 left, then 402). A made-up `cf-connecting-ip` is refused by Cloudflare itself (403).
  - plainspoke.netlify.app: the same made-up headers gave 1, 0, refused, carrying on the count from
    plainspoke.sujit.top. So the visitor is the same person through Cloudflare and direct, which needs the header to match.
  - Trap: this machine switches between IPv6 and IPv4 per connection, and each gets its own allowance. That looked
    like a reset until Netlify's request log showed two real addresses; `curl -4` / `curl -6` pinned it.
  - SC-005: IPv4 and IPv6 of one home line got separate allowances. Mobile data was not tested.
  - Production smoke on the same deploy: every public page 200, old pages (/content, /login, /app, /history, /knowledge,
    /settings, /workspace, /register) 404, median TTFB 0.79-0.91 s from Pune.
- Not tested yet: a paid code running out on the live site.
