# 037: "Turn on Pro" page

Status: approved by the founder 2026-12-22.

## Problem
After paying on Gumroad the buyer lands on /try, a "paste a post" page, and has to find a small link about 965 px
down (1366x650 window). No screen says "you paid, now turn on Pro".

## Buyer's journey
1. Pays on Gumroad. The order page shows the license key and a "Turn on Pro" button.
2. Copies the key and presses the button: `/pro/start` opens with one field.
3. Pastes the key and presses "Turn on Pro".
4. Sees "Pro is on until <date>" and one button, "Write your first post" -> /try.

## Screen: /pro/start
One column, app header, works signed in or out (a key needs no sign-in).

| State | Shows |
|---|---|
| Start | Title "Turn on Pro", key field, button, "Where is my key?" (open your Gumroad receipt email, press its button, copy the License key) |
| Checking | Button busy, field kept |
| On | "Pro is on until <date>, <n> fixes left", "Write your first post", and "On another device, open this page and enter the same key" |
| Already on (working key saved here) | Same as On, plus "Use a different key" |
| Saved key no longer works | Says so, empty field for a new key; link to /pricing if it ended or is used up |
| Saved key could not be checked | "Try again" message, saved key in the field |
| Wrong key | Reason beside the field, key kept |
| Period ended / all fixes used | Reason, link to /pricing |
| Gumroad not answering | "We couldn't check your key just now. Try again.", key kept |

## Data
No database change. The key stays in this browser's localStorage, as today.
Pro on the account (new table, works on every device) is a separate spec after launch.

## API
No change. Reuses `/api/fix/allowance` through `checkAccessCode`. The key never goes in a URL or a log.

## Other links to this page
- Pricing FAQ "How do I get Pro after paying?", and /pay/pro-month link to this page.
- The paywalls do not link here: they take the key in place ("Already paid? Paste your license key or Pro code"),
  because leaving /brief would lose a finished post (found in review, 2026-12-22).
- "Have an access code?" on /try and the sign-in screen stays, so old receipts keep working.
- Gumroad button address, button name and receipt text: a live product change, needs founder OK. Only after the
  page is live on production, or buyers get a 404.

## Done when
- Every state above is checked at 390 and 1440 px, signed in and out, by keyboard too.
- Key field and button are visible without scrolling at 390x664 and 1366x650.
- A real Gumroad test key turns Pro on from this page, and the next rewrite on /try uses it.
- Tests cover each reply from the check; existing tests, lint, typecheck and build pass.

## To check before coding
- Whether waitlist mode blocks this route on production.
- Which screens confused the founder on 12-22.

## Order
Build -> staging -> founder tries it with a real key -> release #130 -> change the Gumroad button -> test order on production.
