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

## 9. Slice 3: client sync (APPROVED 2026-12-18, both 9.2 answers: yes people kind, accept no tombstones)
Slices 1-2 and the sync routes are on staging (#100, #101, #102). This slice makes the browser use them.

### 9.1 Design
- Sync is a layer around localStorage, not a rewrite of the hooks. `lib/sync/client.ts` (pure: fetch and storage injected) pulls and pushes
  one (person, kind) at a time. The vault and voice hooks keep reading and writing localStorage exactly as today; a logged-out app is unchanged.
- Per (person, kind) the browser remembers `{ version, hash }` of the last copy it synced (key `plainspoke-sync-<kind>-<person>`).
- Pull (once per page load, only when signed in):
  - no server copy: push local (create) if local has data;
  - server version == remembered version: nothing to pull;
  - server newer, local unchanged since last sync (hash equal): replace local with server, then reload once so the hooks re-read
    (same reload-instead-of-rekey rule as spec 033; the second load finds nothing to change, so no loop);
  - server newer AND local changed, or first login (nothing remembered): merge, never overwrite. Vault: union by the existing fact key.
    Voice: keep the profile with the later `createdAt`. Write the merge locally, push it, reload once.
- Push: after a save the browser fires a `plainspoke:saved` event (LocalJsonStore.save/clear); the sync layer waits 2 s, sends
  `{ version: remembered, body }`. 409 = someone else wrote: pull, merge as above, retry once, else leave it for the next load.
  Failure is silent to the user except a small "not synced" note on /account; local data is never lost.
- Signed-in state for the client: new `GET /api/auth/status` -> `{ signedIn: boolean }` (cookie checked server-side); sync does nothing when false.
- Account page: "Delete everything" button (confirm step) calls `DELETE /api/sync`, clears the remembered versions, then signs out (`POST /api/auth/logout`): without the sign-out the next page load would upload the local data again. Local data stays on the device.
  Privacy copy on /account and /legal/privacy: stored as plain text, the operator can technically read it, delete-everything removes it.
- What a page load syncs (changed 2026-12-20): the people list, then the ACTIVE person's vault and voice only. Other people sync when they
  become active (switching reloads the page) or when their own data is saved. Why: syncing everyone was 2 sequential requests per person,
  so 25 people meant ~52 requests per load and the 2,000/day sync allowance ran out after ~38 loads. The reload guard is per person
  (at most once a minute each), so a client's data pulled right after a switch still shows.

### 9.2 Needs a decision
1. Client NAMES. The server only has person ids, so on a second device "Asha" would have no name. Recommendation: new blob kind `people`
   (body = the people list) stored under the author's id, via one small additive migration (kind check) + `BLOB_KINDS`. Without it, a second
   device shows clients as "Client 1, 2...". Also needs `DELETE /api/sync?person=<id>` so removing a client removes her server copy.
2. Deletes and conflicts. Normal edits and deletes replace the server copy, so they propagate. In a true two-device conflict the union can
   bring back a fact deleted on the other device. Accepted for the beta (rare, harmless), noted on /account? Recommendation: accept, no tombstones.

### 9.3 Tests (fail first)
Merge: vault union keeps both sides and drops duplicates; voice keeps the later; unchanged-local replace; first login with data on both sides;
409 then merge then retry; no loop on the second load; signed out = no request; push waits for the debounce and sends the remembered version;
a failed push keeps local data. Delete-everything calls DELETE and clears remembered versions. Real check on staging with a real session.

### 9.4 Tasks
T1 lib/sync/merge.ts (+test)  T2 lib/sync/client.ts engine (+test, fake fetch/storage)  T3 saved event in LocalJsonStore (+test)
T4 /api/auth/status  T5 mount sync on /try and /brief (SyncMount component)  T6 people kind + migration + per-person DELETE (if 9.2.1 yes)
T7 account page: delete-everything, sync note, privacy copy  T8 gates, PR into staging, staging check with a real sign-in.
