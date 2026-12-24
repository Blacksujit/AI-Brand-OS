# Plan: S1 access model + model spend cap (spec 035)

Status: plan, 2026-12-20. Builds on D1 (free rewrites counted per Google account).

## 1. Current state (read from code)
- `fixQuota` (app/api/_shared/fixQuota.ts): free = 3 per IP per UTC day; a Pro code has its own lifetime count.
- `/api/fix/questions` calls the model with no quota at all.
- Roast: 10 per IP per day. Studio: 3 per IP per day. Brief: Pro code only.
- Sign-in needs a typed access code (proof cookie checked at /api/auth/google and /auth/callback).
- No global cap: Gemini/Groq daily limits are the only stop.

## 2. Changes
1. **Lifetime count per user.** `QuotaKeys.lifetime(subject)` (kept, no expiry). `QuotaPolicy.freePeriod: "daily" | "lifetime"`
   (default "daily", so roast/studio/sync/waitlist are unchanged). `fixQuota` uses "lifetime" with `FIX_FREE_TOTAL` (default 3),
   keyed by the Supabase user id.
2. **Rewrite route.** A valid Pro code works as today (no sign-in needed: existing buyers keep working). Without one, the route
   resolves the user with `getUser()` (token verified by Supabase). Signed out -> 401 `{error: "signin"}`; no model call, nothing counted.
   Signed in -> reserve on `user:<id>`; used up -> 402 `{error: "quota"}` "You've used your 3 free rewrites."
3. **Model budget.** `ModelBudget` (lib/quota/modelBudget.ts): one shared count per UTC day, `MODEL_DAILY_CAP` (default 1500).
   Taken by every route that calls a model (roast, questions, rewrite, brief, studio) before the call, never given back
   (a failed call may still have cost tokens). Over the cap -> 503 "busy, come back tomorrow", logged `[budget] daily cap reached`.
   Pro code requests count too, but the cap is set well above paid use.
4. **Questions route.** Own scope "questions", 20 per IP per day, plus the budget.
5. **Open sign-in.** Remove the proof-cookie check from /api/auth/google and /auth/callback, the /api/auth/code route and
   lib/auth/eligibility.ts. Login page = one "Continue with Google" button. `/api/auth/google?next=/try` stores an allow-listed
   return path (`/try`, `/brief`, `/account`) in a short httpOnly cookie; the callback sends the user there (default /account?signed_in=1).
6. **Client.** Rewrite 401 signin -> "Sign in with Google to get 3 free rewrites" + button to `/api/auth/google?next=/try`
   (the draft and answers already survive a reload via flow persistence). 402 quota -> existing out-of-fixes screen with new copy
   (the full paywall is S2).
7. **WAITLIST_ONLY** -> false on staging (env), prod at release. No code change.

## 3. Security notes
- The free count is keyed by user id from a Supabase-verified token, never a client value.
- `next` is matched against a fixed list, so it cannot become an open redirect.
- Open sign-in means anyone can store sync blobs: existing caps stay (25 people, SYNC_DAILY_LIMIT per user, body size limits).
- Quota keys stay HMAC-hashed (no user id in Redis in clear).

## 4. Tests (fail first)
- keys: lifetime key has no expiry and differs per subject.
- QuotaGuard lifetime: 3 allowed, 4th refused, next day still refused; daily policy unchanged.
- ModelBudget: cap reached -> refused, count not over the cap; cap per day.
- next-path: allow-list, rejects `//evil.com`, `https://...`, `/try/../x`.
- Route-level checks with curl on dev: signed out rewrite -> 401 and no model call; Pro code -> works signed out.
