# 036 Signed-in workspace (/home)

Status: APPROVED 2026-12-21. Design = board v2 (artifact a7ae7341-1db7-4ff2-81a2-5f9db532b917, version 1797799352-6859).
Founder answers (12-21):
- A. Sign-in lands on /home. /account stays, as settings only, reached from the account menu.
- B. Recent posts are kept on this device only for launch (localStorage, max 20, per person). Not synced.
- C. Keep everything: account menu, draft box on /home (hands off to /try), Pro strip on the last post, Monday brief preview from saved facts, free-rewrite count always visible.

## 1. Problem
After Google sign-in, people land on /account, a settings page. Facts, voice, clients, free rewrites left and past posts are never shown together, and Sign out / Account are hard to find. A signed-in person has no answer to "what do I do next?", and a free user never sees what Pro would have given them.

## 2. Scope (slices, each its own PR into staging)
**S1 Server: who and how much.**
- `GET /api/auth/status` adds `email` and `firstName` when signed in (additive; `{signedIn:false}` unchanged). firstName = user_metadata.full_name or name (first word), else the email's local part. no-store.
- `POST /api/fix/allowance` body `{accessCode?}` (code in the body, never the URL). Reads the same counter the rewrite route uses. It never calls a model and never takes a use.
  - valid code -> `{plan:"pro", remaining, limit, expiresOn}`.
  - expired code -> `{plan:"expired"}`; unknown code -> 400 `{error:"code"}`.
  - no code + signed in -> `{plan:"free", remaining, limit}` (subject `user:<id>`, as in the rewrite route).
  - no code + signed out -> 401 `{error:"signin"}`; auth not configured -> 503.
  - Store unreachable -> 503 `{error:"unavailable"}`, never a made-up number.
- `QuotaStore.peek(key)` (Memory: map; Upstash: GET; Fallback: primary only, an error is logged and rethrown so the route answers 503; the backup never counted this key, so it would show a false full count). `QuotaGuard.remaining(subject, code, now)`.
- Sign-in redirect: `afterSignInUrl` default `/home`; `/home` joins the allowed return paths.

**S2 Recent posts (device only).** Pure `lib/posts/recent.ts` (parse, add, cap 20, newest first, junk dropped) + `features/posts/useRecentPosts.ts` (LocalJsonStore + notifySaved, key `plainspoke-recent-posts` per person, added to PERSON_LOCAL_KEYS so removing a client deletes it). Saved when a rewrite succeeds. Entry: `{id, at, post, claims, traced, channels}` where traced = sourced sentences and claims = sourced + unsourced (linking sentences hold no claim, so they are not counted). Meta line: "Fri 19 Dec · LinkedIn · every claim traced" or "4 of 5 claims traced".

**S3 Account menu.** Replaces HeaderAccountLink. Signed out: "Sign in". Signed in: pill button (red handwritten initial + first name + chevron), menu: email, plan line ("Free · 2 of 3 rewrites left" / "Pro until Sun 18 Jan"), Workspace (/home), Account and sync (/account), Plans and Pro (/pricing), Sign out (POST form, red). Keyboard: Enter/Space opens, Escape closes and refocuses the button, focus moves into the menu. Phone: full-width panel. Header nav for signed-in people: Workspace, Monday brief, Pricing (Waitlist link removed once the waitlist is gone; it stays while WAITLIST_ONLY is on).

**S4 /home page.** Signed out -> redirect /login?next=/home. Includes SyncMount.
- Hero "What are you posting this week?" + draft box + "Mark my draft": writes `{step:"draft", post}` to the active person's flow key in sessionStorage, then goes to /try (draft step, text filled, roast not auto-started). The draft never goes in the URL.
- Margin: free rewrites as 3 pen boxes (used ones struck) + price line, or the Pro line. Loading and unavailable states say so; no number is guessed.
- Your desk: recent posts (S2), facts on file (vault count + latest 3), voice (honest derived lines only: "Learned from your N posts", "About N words a sentence"). Each has an empty state.
- Free only: Pro strip on their last post (LinkedIn version shown; X and Threads = empty slots + "Pro writes these too", no fake text) and a Monday brief preview listing questions it would ask from their saved facts; one Get Pro -> /pricing with "paid once by UPI, never renews".
- Pro: "Pro until <date> · N of 200 posts left", Monday brief first on Mondays.
- First run (no posts, no facts): "You're in, <name>." 3 steps, one button.

## 3. Not doing
Server-stored post history, countdowns or urgency, price changes, model calls for previews, auto-starting the roast.

## 4. Acceptance
- Sign-in lands on /home?signed_in=1; /account still works from the menu.
- Allowance never changes the count (test: peek before/after equal) and never calls a model.
- A forged or missing session gets 401 from the allowance route; an unknown code 400.
- Recent posts: 21st entry drops the oldest; removing a client deletes their list; a tampered store reads as empty.
- Menu works by keyboard only; Escape closes it; Sign out ends the session.
- /home at 390 and 1440 px: no sideways scroll, no console errors, empty states and Pro variant shown honestly.
- Gates: npm test, npx tsc --noEmit, npm run lint (frontend/).
