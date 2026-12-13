# 017 Waitlist (spec + plan + tasks, one page)

Status: BUILT, draft PR #35. Waiting on a live Supabase test and the founder's go. Founder 2026-12-13: launch a waitlist page first to collect users, launch the product after. Monday brief and the Pro buttons stay as they are.

## 1. Why and for whom
A consultant who posts weekly to win work lands on Plainspoke before it is open to everyone. They leave an email, and the founder invites them one by one (the five-consultant pilot in `docs/gtm/PILOT_5_CONSULTANTS.md` stays the first cohort). Cost if wrong: a lost lead, a leaked email, or spam in the list. Nothing here touches the roast, rewrite, vault or payments.

## 2. Requirements
R1. Page `/waitlist`: one headline, one line of what Plainspoke does, an email field, an optional one-line "what do you write about" (max 200 chars), a "Join the waitlist" button. Same paper/red-pen look as Home. No fake counts.
R2. On success: "You're on the list. We'll email you when your invite is ready." Joining twice with the same email shows the same success (no leak of who is already on the list).
R3. Honest errors: invalid email, too long, rate limited, store down. A failure never says "joined". Typed values are kept.
R4. Short disclosure beside the form. The privacy page lists the waitlist email and note, the Supabase storage, and that they are kept until the person asks for removal. DONE.
R5. Abuse: server-side email validation, 254-char cap, per-visitor daily rate limit (hashed IP, existing quota guard, scope `waitlist`, `WAITLIST_DAILY_TRIES`, default 10), hidden honeypot (a filled honeypot returns the normal success and stores nothing), body size cap.
R6. Storage: Supabase Postgres, table `waitlist_signups` (`supabase/migrations/20261213_waitlist.sql`): RLS on, no policies, `anon` and `authenticated` revoked, email lowercased and unique, note at most 200. Written only by our server with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` over PostgREST (`on_conflict=email`, ignore duplicates). No new dependency. If the settings are missing the route returns 503 and does not pretend to save; there is no memory fallback, because an email lost on restart is a silent failure.
R7. No email, note or IP in logs or responses. Logs carry outcome and latency only.
R8. Founder can read the list: `npm run waitlist:export > waitlist.csv` from `frontend/` (`scripts/waitlist-export.mjs`, server env, pages through the table, defuses spreadsheet formulas in notes). Not a public route. Delete the CSV when done.
R9. Mode: `WAITLIST_ONLY=true` (build-time) makes Home the waitlist and the product moves to `/try`, the link given to invitees. Off by default. Turning it on or off needs a redeploy. Home stays static for CDN scale.

## 3. Design
- `lib/waitlist/email.ts` pure: `parseEmail(raw)`.
- `lib/waitlist/store.ts`: `WaitlistStore` port, `SupabaseWaitlistStore`, `createWaitlistStore(env)` (null when unset). Errors carry our own message only (no key, no address).
- `lib/waitlist/handler.ts`: validate, honeypot, rate limit, store, safe responses. `app/api/waitlist/route.ts` injects dependencies.
- `features/waitlist/`: `WaitlistPage`, `WaitlistForm`, `copy.ts` (no vendor names on screen).
- `app/waitlist/page.tsx`, `app/try/page.tsx`, Home switch on `WAITLIST_ONLY`.
- Why the service-role key and not the anon key with an insert policy: the anon key is public, so bots could skip our honeypot and rate limit.

## 4. Tests
Unit and handler tests are in `lib/waitlist/*.test.ts` (valid/uppercase/spaces/no @/255 chars/newline injection; success, duplicate, honeypot, rate limit, bad body, no settings 503, store throws 503 with no echo). Fakes only: nothing has run against a real Supabase yet.
Live checks, still to do: POST twice with one email (both 200, one row), bad email 400, honeypot 200 and no row, no env 503; `/waitlist` at 390x844 and 1440x900 (no overflow, keyboard, focus to result).

## 5. Decisions (founder)
1. Mode: (b) built, `WAITLIST_ONLY`. Set it to `true` only when launching the waitlist.
2. Optional note: kept.
3. Invites: manual from the export. Automatic emails would need a mail service, out of scope.

## 6. Scale and limits
- Static pages are CDN-served; only `/api/*` runs as functions. A signup is one small insert, fine for thousands a day on the free tier.
- The real bottleneck for the product is the LLM free tiers (roast is two calls, then questions and rewrite). Per-visitor daily quotas bound it, but about 100 users at roughly 6 calls a day can hit provider per-minute limits. Invite in small batches; the backup provider is wired.
- Quota counts live in Upstash and fall back to per-instance memory if unset, which under-counts across instances (spec 015 T12). Confirm `UPSTASH_*` and `QUOTA_HASH_SECRET` in production.

## 7. Not checked yet
Live Supabase insert and export; browser walk of `/waitlist`; email deliverability (out of scope); deletion on request is manual by email. The Agency "Join the waitlist" mailto on `/pricing` is separate and left alone.
