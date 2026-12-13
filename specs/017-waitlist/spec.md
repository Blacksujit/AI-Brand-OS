# 017 Waitlist (spec + plan + tasks, one page)

Status: DRAFT for founder approval. Founder 2026-12-13: launch a waitlist page first to collect users, launch the product after. Monday brief and the Pro buttons stay as they are.

## 1. Why and for whom
A consultant who posts weekly to win work lands on Plainspoke before it is open to everyone. They leave an email, and the founder can invite them one by one (the five-consultant pilot in `docs/gtm/PILOT_5_CONSULTANTS.md` stays the first cohort). Cost if wrong: a lost lead, a leaked email, or spam in the list. Nothing here touches the roast, rewrite, vault or payments.

## 2. Requirements
R1. Page `/waitlist`: one headline, one line of what Plainspoke does, an email field, an optional one-line "what do you write about" (max 200 chars), a "Join the waitlist" button. Same paper/red-pen look as Home. No fake counts, no "join 1,200 others".
R2. On success: "You're on the list. We'll email you when your invite is ready." Joining twice with the same email shows the same success (no leak of who is already on the list).
R3. Honest errors: invalid email, too long, rate limited, store down. A failure never says "joined". Typed values are kept.
R4. Short disclosure beside the form: the email is used only to send the invite, stored by Plainspoke, removed on request to the support email. Privacy page gets a matching paragraph.
R5. Abuse: server-side email validation, 254-char cap, per-IP rate limit (hashed IP, existing quota keys), hidden honeypot field (a filled honeypot returns the normal success and stores nothing), body size cap.
R6. Storage: Upstash Redis already used for quota (no new service, no cost). If Upstash is not configured the route returns 503 "waitlist is closed for a moment" and does not pretend to save. Memory fallback is NOT used here, because an email lost on restart is a silent failure.
R7. No email, note or IP in logs. Logs carry outcome and latency only.
R8. Founder can read the list: `npm run waitlist:export` (script reads Upstash with the server env and prints CSV). Not a public route.
R9. Header gets a "Waitlist" link. Modes (founder decides, section 5): the product stays reachable.

## 3. Design
- `lib/waitlist/email.ts` pure: `parseEmail(raw)` trims, lowercases, validates, caps length.
- `lib/waitlist/store.ts`: `WaitlistStore` interface `{ add(entry): Promise<"added"|"exists"> }`; `UpstashWaitlistStore` uses `HSETNX waitlist:<ns> <email> <json{at,note}>` over REST (same fetch/timeout style as `lib/quota/upstashStore.ts`).
- `app/api/waitlist/route.ts`: parse, honeypot, rate limit, store, map to the safe responses. Dependencies injected like the other routes.
- `features/waitlist/` : `WaitlistForm.tsx`, `copy.ts` (all copy there, no vendor names on screen per memory no-tech-copy-in-ui), `useWaitlist.ts`.
- `app/waitlist/page.tsx`: composes the form; `generateMetadata` for the share preview.
- `scripts/waitlist-export.mts`.

## 4. Tests (public behaviour, fail without the change)
- parseEmail: valid, uppercase, spaces, missing @, 255 chars, unicode, header-injection newline.
- route: success, duplicate shows same success, honeypot stores nothing, 11th request from one IP is 429, bad body 400, no Upstash 503, store throws 503 and body never echoes the email or token.
- store: HSETNX answers 1 and 0 map to added/exists; timeout and bad answer throw a typed error with no key or token in the message.
- UI: error keeps typed values; success replaces the form; button disabled while sending.
- Browser at 390x844 and 1440x900: no overflow, button fully visible, keyboard works, focus moves to the result.

## 5. Decisions needed from the founder
1. **Mode.** (a) `/waitlist` is one page among others and Home stays the product; or (b) a `WAITLIST_ONLY=true` setting makes Home show the waitlist and the product moves to `/try`, a link you give invitees. Recommended: (b), because it matches "waitlist first, then launch". Turning it off is one setting plus a redeploy.
2. **Optional note field.** Keep "what do you write about" (helps pick the first five), or email only?
3. **Where invites come from.** Manual: you read the export and email people yourself. Automatic emails would need a mail service, so out of scope.

## 6. Tasks (about half a day)
T1 email.ts + tests. T2 store.ts + tests. T3 route + tests. T4 form + copy + page. T5 header link, privacy paragraph. T6 export script. T7 gates (`npm test`, typecheck, lint, build), browser walk at 390/1440 with real Upstash env. T8 PR (draft), then merge on founder go.

## 7. Not checked yet
Upstash free-tier command limits for the expected volume (a few hundred signups is fine); email deliverability (out of scope); GDPR deletion is manual by email.
