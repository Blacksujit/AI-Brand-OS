# 034 Accounts and server sync (F22)

Status: APPROVED 2026-12-18 (founder: privacy model A; code-holders-only taken as the recommended default, not explicitly answered).

## 1. Problem
Vault (facts) and voice live in one browser's localStorage. A consultant who switches laptop, clears data or opens a phone loses
what Plainspoke learned. That is the only reason a paying user would want an account, so it must work before we ask for money.

## 2. Scope
In: email-link login, store vault + voice per person (spec 033 "Me" and clients) on the server, sync across devices, delete-my-data.
Out: drafts (stay in the tab), social login, passwords, teams, payments, changing how rewrites work.

## 3. Design
- Auth: Supabase Auth email link, in the project we already run, through the official `@supabase/ssr` package (session cookies and
  refresh handled by the maintained library, not by hand-rolled token code). One new dependency, same vendor as supabase-js. No second vendor, no migration. Tables are plain Postgres, so
  moving to Neon later is a dump and restore.
- Table `user_blobs(user_id, person_id, kind, body jsonb, version int, updated_at)`, PK (user_id, person_id, kind),
  kind in ('vault','voice'). Row Level Security: a user reads and writes only rows where user_id = auth.uid().
- API: `GET/PUT /api/sync/[kind]?person=<id>` using the user's session, not the service key. PUT sends the version it started
  from; a stale version gets 409 and the client merges (vault already has a dedupe merge) and retries once.
- First login: local data is merged into the server copy, never overwritten. Export file keeps working as the backup.
- Limits: body 256 KB, person id must match the existing id regex, 25 people per user, sync rate-limited per user in Upstash.
- Staging writes to the same tables with a `-staging` suffix like the waitlist (spec 029 pattern).

## 4. Tests (fail first)
Another user's id in the URL or body returns nothing and writes nothing; person id with `../` or odd characters is rejected;
oversize body 413; stale version 409; first-login merge keeps both sides; logged-out app behaves exactly as today.
Real-database RLS test against the staging table, not a fake.

## 5. Founder decisions needed
1. Privacy model. Vault facts can be confidential client details. (A) Plain text in Postgres behind RLS: simple, magic-link only,
   but we (the operator) can technically read it, so the privacy page must say so and a "delete everything" button must exist.
   (B) Encrypted in the browser with a passphrase: we cannot read it, but a lost passphrase means lost data and login gets harder.
   Recommendation: A for the beta, B only if a buyer asks. Indian data-protection duties are unverified and need a proper read.
2. Who gets an account: everyone, or only access-code holders (Pro / invite)? Recommendation: code holders only. It becomes a
   reason to pay and it limits abuse while we have no users.

## 6. Not decided here
Kafka, Rust, Neon: no measured need (see session 109). Revisit only when a number says so.

## 7. Decisions and build order
Decided: (1) plain text behind RLS, privacy page says the operator can technically read it, delete-everything button ships with it;
(2) only access-code holders can create or use an account.
Blocker for real users: Supabase's built-in email only sends to our own team's addresses (docs checked 2026-12-18). Login emails to
customers need custom SMTP (a free-tier sender such as Resend, needs a domain record on sujit.top and an API key from the founder).
Slices 1 and 3 do not need it; slice 2 can be tested with a team address only.
1. Migration + store + sync API + RLS tests (no UI).
2. Login page, callback, logout, code-holder check.
3. Client sync hook, first-login merge, delete-everything, privacy copy.

## 8. Login method (founder 2026-12-18)
Slice 2 uses Google sign-in (Supabase OAuth) first: no email sending, so no SMTP blocker. Email link and custom SMTP are parked;
Gmail SMTP is the fallback for anyone without a Google account. Founder-side config, done in the dashboards (never pasted in chat):
a Google Cloud OAuth client (consent screen + redirect URI from Supabase), then its client ID and secret entered in Supabase
Auth > Providers > Google. Section 7's SMTP blocker no longer applies to slice 2.
