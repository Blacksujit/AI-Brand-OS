# 024 Founding page terms and seat counter (one page)

Status: approved by founder 2026-12-14 (wording and hand-edited counter as written); built.

## Why
Founder decision 2026-12-14: no refunds (disputes), so the protection is "try it on your draft before paying". Today the only refund line is the last sentence of step 4 on the pay page ("Payments are non-refundable"), after the buyer has already paid. A buyer who finds it later has a dispute case. The founding seat also says "Ten seats" but shows no count.

## Changes
1. Pay page, all payable items: a short notice ABOVE the QR, before the steps:
   "Try it on your own draft first. Payments are non-refundable, so pay only once you have seen it work for you."
   The existing step-4 sentence stays. The notice is plain text, not hidden in a link.
2. Founding seat only: a seat line from one hand-kept constant pair in `features/offer/content.ts`:
   `FOUNDING_SEATS_TOTAL = 10`, `FOUNDING_SEATS_TAKEN = 0`.
   - Shows "N of 10 seats left" on `/pay/founding-pro` and on the founding row of `/pricing`.
   - When 0 left: the pricing row and pay page say the seats are gone and show no QR for `founding-pro`.
3. Terms the page must state, from facts already true: Rs 999, 12 months from the day we confirm payment, no auto-renew, paid by UPI, Pro code emailed after the UTR is matched, no refunds.

## Rules
- The counter is NOT live data. There is no payments table (checkout is parked), so the founder edits `FOUNDING_SEATS_TAKEN` and ships when a UPI payment with a UTR arrives. A stale number is a false claim on a sales page: the edit is part of the "record a sale" step.
- No urgency tricks: no countdown, no "only 2 left" styling beyond the plain number. No invented demand claims.
- No change to prices, the cap of 10, or the legal pages. If the cancellation policy page should say more, that is a separate change: legal wording is the founder's call.

## Tests
- content.test.ts: seats left = total minus taken, never below 0, and the sold-out state hides the pay link for `founding-pro` only.
- Pay page notice is covered by a node test on a pure `payNotice(item)` helper (the repo has no DOM test runner).

## Not covered
Whether a no-refund policy holds up in Indian consumer law or with UPI chargebacks is not verified here. Worth one read by someone qualified before real money arrives.

## Founder questions
1. Is the notice wording OK, or should it name the free fixes ("use the 3 free fixes first")?
2. Hand-edited counter acceptable, or hide the count and keep only "10 seats"?
