# 029 Staging, then the complete launch: status and plan

Status: APPROVED by the founder 2026-12-14 (answers in section 3). S1 done (#66), S2 done (#67), build font flake fixed (#69), 015 task status (#68). Netlify branch deploy for staging enabled by the founder 12-14. Branch-deploy env set 12-14: SUPABASE_URL (all), SUPABASE_SERVICE_ROLE_KEY and UPSTASH_REDIS_REST_TOKEN (same as production), UPSTASH_REDIS_REST_URL, QUOTA_NAMESPACE=live (code adds -staging), its own QUOTA_HASH_SECRET, WAITLIST_ONLY=true. INVITE_CODES set 12-15 to one staging-only QA code (not a production code). Not set on staging: EDGE_SECRET (staging is not behind Cloudflare). S3 done 12-15 on staging: 3 rewrites grammatical, no name note for Pune/Demo, prompt fix-4; questions asked for the industry, not a client name; score 0 reads "All you". Open: 2 of 3 question calls fell back because Gemini timed out and the Groq key on branch deploys returns 401 (production key not checked). Cloudflare header rule fixed 12-14 (#71).
Inputs: docs/mvp/08_FEATURE_LIST.md, docs/gtm/11_GTM_STRATEGY.md, docs/BETA_SHIP_SPEC.md, docs/BETA_BUILD_PLAN.md, specs/*, and the code on main at 54aaca6. Each row was checked against the code or the live site on 12-14, not only the docs.

## 1. Conclusion
- The planned product is built. Every core feature (F1 to F14, F16 to F18, P1 to P3, P5) is on main and live behind the invite gate.
- What remains for a launch you can trust is hardening, not features: a staging stage, removing the old BrandOS pages that are still live, a full acceptance walk on staging, and four checks that need you (Cloudflare, a real UPI payment, judge spot-check, phones).
- Your 2-day estimate holds for that work, provided the Cloudflare access and a second phone are available on day 2.
- It does NOT hold if "complete product" means accounts and sync (F22) or learning from edits (F19). F22 is several days of work plus a new data-protection surface. F19 needs 5 of your real draft/final pairs and a POC that must pass first. Decision 1 below.

## 2. Built vs remaining (checked 12-14)
| # | Feature | State | Evidence / what is missing |
|---|---|---|---|
| F1 | Junk filter | Built, live | Code + fixtures |
| F2 | Roast, score, share card | Built, live, verified | Share card checked live 12-14 (#64, md5 differs per token) |
| F3 | Model judge + rules-only fallback | Built, live | Fallback label in code and route tests. Missing: your spot-check of the eval labels. specs/015 tasks.md shows 0 of 13 ticked although built (doc drift) |
| F4 | Questions then rewrite | Built, live | #65 merged; live check after deploy still pending |
| F5 | Source per sentence | Built, live | tasks 26/26 |
| F6 | Fact vault (incl. download/load file) | Built, live | Code has export/import; only open task is the old PR step |
| F7 | Voice fingerprint (/studio) | Built, live | Not walked live recently |
| F8 | Monday brief (/brief) | Built, live | Not walked live recently |
| F9 | X and Threads versions | Built | Pro only |
| F10 | Waitlist + ref (021) | Built, live | 0 real signups |
| F11 | Invite gate | Built, live | |
| F12 | UPI pay pages + founding terms (024) | Built, live | Missing: one real payment from a second device |
| F13 | Pro and invite codes | Built | |
| F14 | Usage counts in Upstash | Built, live | Missing: 009 T024-T026. Behind the Cloudflare proxy every visitor may share one IP, so one shared free allowance on plainspoke.sujit.top. Needs your Cloudflare rule + EDGE_SECRET |
| F15 | Dodo checkout | Parked | Dodo verification failed; UPI only |
| F16-F18 | Waitlist sample card, paper theme, copy rules | Built, live | |
| F19 | Learns from your edits (013) | Spec only | Needs 5 real pairs + POC pass |
| F20 | plainspoke-lint (014) | Parked | POC failed |
| F21 | Talk it out | Parked | |
| F22 | Accounts and sync | Not started, not promised | Vault lives in one browser |
| P4 | TTFB fix | Blocked | Needs Cloudflare access |
| NEW | Old BrandOS pages live | BUG | /content, /history, /knowledge, /settings, /workspace, /login, /register return 200 on plainspoke.netlify.app; /content shows "BrandOS". Dead dashboard code calling a backend that is not deployed |
| NEW | Staging stage | Not started | main deploys straight to production today |

## 3. Staging design (ADR-029-1)
Context: PRs to main auto-merge after CI (auto-ready.yml, auto-merge.yml) and Netlify deploys main to production at once. Nothing is tested on a production-like copy before users see it.

Decision:
1. A long-lived `staging` branch. Feature PRs target `staging`; CI and auto-merge run there as they do now.
2. Netlify branch deploy for `staging` (free plan) at staging--plainspoke.netlify.app. Production stays on main.
3. Promotion: one release PR `staging -> main`, labelled `no-automerge`. It merges only with your OK after the staging test plan (section 5) passes.
4. Data split:
   - Upstash: same database, separate count namespace (the quota code already supports a namespace for previews). No new paid service.
   - Supabase: a second free project for staging with the same waitlist table, so test rows never reach the real list. (Free plan allows 2 projects; check before creating.)
   - Model keys: same keys; staging is behind the invite gate, so cost stays small.
5. Staging is not indexed: noindex header on the branch deploy.
Consequences: one extra merge step per release; env vars must be set per deploy context in Netlify (check the free plan allows per-context values; if not, use the branch name to pick settings in code). A/B tests are not useful until there are users; staging gives a safe place to compare two versions by hand instead.

### Founder answers (12-14) and implementation decisions
- Founder: staging approved; F19 (edit learning) in; F22 (logins + server-stored vault/voice) in, via its own spec first; UPI payment reported tested by the founder; Cloudflare "MCP installed" but no Cloudflare tools exist in this session (ask to reconnect).
- Supabase: the MCP cannot create projects (and branching is paid), so staging uses a second table `waitlist_signups_staging` in the same project (`create table ... (like public.waitlist_signups including all)`, RLS on, revoke anon/authenticated). Also avoids free-project pausing.
- Stage detection: next.config inlines Netlify's build-time `CONTEXT` as `DEPLOY_CONTEXT`; `lib/config/stage.ts` maps "production" to production and anything else (branch-deploy, deploy-preview, local, CI) to staging, so a missing value never touches live data. Read as the literal `process.env.DEPLOY_CONTEXT` (Next only replaces literals) and inject the stage into createWaitlistStore and createQuotaBackend.
- Quota: staging namespace = `${QUOTA_NAMESPACE}-staging`; production unchanged.
- noindex: next.config headers() adds `X-Robots-Tag: noindex` when CONTEXT is not production.
- netlify.toml env does NOT reach functions at runtime, so do not rely on [context.*.environment].
- GitHub: add `refs/heads/staging` to ruleset 28875118 (CI must pass, no deletion, no force push). ci.yml on [main, staging]; auto-merge.yml and auto-ready.yml on [staging] only; branch-sweep.yml skips `staging`. Release PR staging -> main merged with a merge commit (`gh pr merge --merge`, never squash, never --delete-branch) so histories stay shared.
- Founder step: Netlify UI > Build & deploy > Branches and deploy contexts > Branch deploys: add `staging` (the Netlify MCP cannot set this).

## 4. Order of work (about 2 days)
| Step | Work | Who | Done when |
|---|---|---|---|
| S1 | Staging branch, workflow targets, Netlify branch deploy + env, Supabase staging project, Upstash namespace, noindex | Me; you set Netlify/Supabase env if MCP cannot | staging URL serves the staging commit; a test signup lands in the staging table only; counts use the staging namespace |
| S2 | Remove old BrandOS pages and their dead code (frontend only) | Me | Those URLs return 404 on staging; tests, typecheck, lint, build pass; /, /try, /waitlist, /pricing, /studio, /brief, /r, /pay unchanged |
| S3 | #65 live check, on staging | Me | Questions never ask a client name; rewrite grammatical; no false name note; low band reads well |
| S4 | Full acceptance walk on staging (BETA_SHIP_SPEC section 5), 390 and 1440. DONE 12-15, see section 7 | Me | Every row passes or has a written exclusion; fixes go through staging |
| S5 | Doc drift: 015 tasks, 08 feature list. DONE 12-15: README rewritten where it said the score never uses a model, "free, no signup", numbers-only check, 155 tests; DESIGN.md had no drift | Me | Docs match the code |
| S6 | Cloudflare rule + EDGE_SECRET (009 T024-T026), then TTFB (P4) | You give access, I test | Made-up IP headers do not reset counts; two networks get separate allowances; median first byte under 1 s |
| S7 | One real UPI payment from a second device, code redeemed | You | Payment with UTR recorded, code opens Pro |
| S8 | Judge label spot-check (20 rows) | You, 20 minutes | Agreement noted in specs/015 |
| S9 | Release PR staging -> main | You approve | Production smoke passes |

## 5. Staging test plan (every release)
- Gates: npm test, typecheck, lint, build.
- Browser (Playwright, 390 and 1440): roast valid, junk, non-English; rules-only fallback (mocked); questions with back, skip, reload; rewrite and source chips; invented name/number flagged; vault save, reload, download, load; free limit; model and rewrite errors with retry; waitlist signup; pay page.
- Black-box: curl every public route for status; made-up IP headers against quotas; og card per token.
- No console errors, no sideways scroll.
- Recorded in the release PR: what ran, what used mocks, what was not tested.

## 6. Decisions needed
1. Does "complete product" for this launch include accounts/sync (F22) or learning from edits (F19)? My recommendation: no. Ship the hardened product; revisit after 3 paying users.
2. Approve the staging design (section 3), including a second free Supabase project.
3. Day 2 needs Cloudflare access and a second phone for the payment test. Are both available?

## 7. S4 result (2026-12-15, staging, Playwright)
Gates on e9cb928: npm test 451/451, typecheck, lint, build pass. Every row below ran at 390 px; the result page also at 1440 px. No sideways scroll at either width.

| Check | Result |
|---|---|
| Public routes | 200 for every public page; /content /login /app 404; noindex header on staging |
| Roast: valid, junk, Hindi | Pass. Junk is refused inline with the button disabled; Hindi gets "reads English only" and can still go on |
| Questions: next, back, skip, reload | Pass. Reload brings back the same question with the answer kept. No client name asked |
| Free limit | Pass. Heading says "free posts", the alert below says "free fixes" (wording mismatch, open) |
| Rewrite, source chips, edit | Pass. Chips open to the question asked; after an edit, "your edits aren't checked" shows and the LinkedIn link carries the edit |
| Invented number and name (mocked response) | Flagged with "Take it out", which removes the sentence. Names were called "number": fixed in #75 |
| Saved facts | Pass. Save, reload, download, delete, load back ("Added 1 fact, 2 were already there"), bad file gives a clear, announced message |
| Questions and rewrite errors (mocked 503) | Pass. Error shown as an alert, answers kept, retry works, and a failed rewrite does not use a fix |
| Pay page, share card | Pass. ₹149, QR and UPI ID; /api/og 200 image/png |
| Console | Only the browser's own lines for expected 402/503 responses |

Not tested in the browser: rules-only roast fallback (the model call is server side; unit tests cover it); waitlist signup (checked 12-14 against waitlist_signups_staging).

Open findings, not fixed:
- Made-up X-Forwarded-For gives a new free allowance on staging and production. S6 (EDGE_SECRET, 009 T025) closes it.
- Groq key on branch deploys returns 401, so questions fall back when Gemini is slow.
- Numbers are compared without % or units, so "40%" in a rewrite is not flagged when the user said "40 minutes". Documented in lib/fix/core.ts; a product call.
- "Google Sheets" gives a name note for "Sheets".
- A roast headline named Gmail, which the draft never mentioned.
- The failed-rewrite screen says "didn't use a free post" and then "didn't use a fix".
