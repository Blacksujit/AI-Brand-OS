# 018 First payment (spec + plan + tasks, one page)

Status: APPROVED by founder 2026-12-13 ("start shipping, don't ask again"). Inputs: `docs/research/07_COMPETITOR_PASS.md`, `docs/gtm/09_FIRST_PAYMENT_PLAN.md`.

## 1. Segment (decided first)
Independent consultants, coaches and founders who post on LinkedIn at least weekly to win work. Why them: a generic post costs them leads, they have a real draft every week, and they pay for tools with their own money. Not for agencies, ghostwriters or people who post rarely.

## 2. Offer and price (a test, not a conclusion)
- **Pro, 30 days: Rs 149**, one UPI payment, no auto-renew. Below every competitor entry (about Rs 1,600+ a month at 19.95 USD), not a toy price.
- **Founding seat: Rs 999 for 12 months**, 10 seats, for observed pilot consultants. The cap is kept by hand: we only send a pay link to people who completed an observed session.
- Free unchanged. Agency and Done for you are hidden from `/pricing`; their pay pages stay so existing links keep working.
- Pass bar: at least 3 of the first 10 offered pay within 7 days (then next cohort Rs 299). If 0 pay, change audience or offer, not the price.
- Paid claim to lead with (from the competitor pass): every sentence shows the fact you gave us that it came from; anything we can't trace is flagged. Never "first" or "only".

## 3. Requirements
R1. The waitlist success state no longer says "Have an invite link? Open Plainspoke". It says "Got an access code? Enter it" and links to `/try`.
R2. While `WAITLIST_ONLY=true`, `/try` shows the product only to a visitor holding a valid access cookie; everyone else sees a short code form. When the mode is off, `/try` is open as before.
R3. `POST /api/invite {code}`: compares against `INVITE_CODES` (comma separated, trimmed, case-insensitive, at least 6 characters each) in constant time. Match sets an `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookie `ps_invite` for 30 days. The cookie value is an HMAC of the code with `QUOTA_HASH_SECRET`, never the code itself. Removing a code from `INVITE_CODES` invalidates its cookies.
R4. Abuse: per-visitor daily tries via the existing quota guard (scope `invite`, `INVITE_DAILY_TRIES`, default 20), body cap, no code in logs or responses, wrong code gives one message that does not say how close it was. Missing `INVITE_CODES` or secret: 503, gate stays closed.
R5. `payableItems`: `pro-month` becomes Rs 149 for 30 days (name "Plainspoke Pro, 30 days"); `pro-year` is replaced by `founding-pro` Rs 999 for 12 months. `/pricing` shows Free and Pro 30 days only, with the founding seat as one line below Pro, and no Agency, no Done for you, no interval switch.
R6. Copy, FAQ, terms and refund text say "30 days" and match the new items. The Monday-brief and Pro features list stays.

## 4. Honest limits
- The gate protects the page, not the API: someone who knows `/api/roast` can still call it, bounded by the per-visitor daily quotas. It is a way to make invites real (a person, a code), not a security boundary.
- The founding cap is manual, not enforced in code.
- Demand is unproven; this is a pricing test with no data behind the number.

## 5. Design
- `lib/invite/invite.ts` pure: `parseInviteCodes`, `inviteToken`, `isValidInvite`, `matchCode`.
- `lib/invite/handler.ts`: `handleInvite(rawBody, ip, deps)` returns status, body and the token to set. `app/api/invite/route.ts` is the composition root.
- `features/invite/components/InviteGate.tsx` + `copy.ts`; `app/try/page.tsx` reads the cookie (dynamic page).
- `features/offer/content.ts` + `PricingPage` + `ProPurchase` simplified.

## 6. Tests
Pure: code parsing, token is not the code, token changes with secret, removed code invalidates. Handler: match, case-insensitive, wrong code 401 with no echo, rate limit 429, bad body 400, not configured 503, logs never contain the code. Offer: prices and item ids. Real-system check: production build, POST wrong/right code, cookie flags, `/try` with and without cookie, `/pricing` at 390 and 1440.
