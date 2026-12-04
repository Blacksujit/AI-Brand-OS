# 07 - Metrics, funnel, and kill/pivot criteria

Source for the pass bar: research 01, section 6 ("Pass bar: 3 of 30 pay. If under that, pivot to D at low price for volume"). Everything else here is my suggestion. Log numbers in the tracking sheet from 05; do not estimate.

## The funnel (paid pack)

| Stage | What counts | Where recorded |
|---|---|---|
| 1. Qualified | Row scoring >= 4/6 in the target sheet | sheet |
| 2. DM sent | Personalised first message sent | `dm1_date` |
| 3. Replied | Any real reply | `dm1_reply` |
| 4. Sample accepted | They said yes to a free sample | `sample_offered` |
| 5. Sample delivered | You sent it | `sample_sent_date` |
| 6. Positive reaction | "Sounds like me" or "close" | `sample_reaction` |
| 7. Pack offered | Link sent while payments are live | `pack_offered` |
| 8. Paid | Money received in Dodo/Razorpay | `pack_paid`, `amount` |

Report the ratios between adjacent stages. The weakest ratio tells you what to fix. For example: low reply rate means fix the first message; high acceptance but low positive reaction means the output isn't good enough; high positive reaction but no pay means price or trust.

Research 03 estimates a 10-20% reply rate and a small fraction paying. That is the research author's own estimate, not data. Your numbers replace it.

## The free-card loop

| Stage | What counts |
|---|---|
| Visits | Visitors to the card page |
| Reports run | Completed reports |
| Shared | Card image shared or share button clicked |
| Referral clicks | Visits via the ref link |
| Upsell | Rs 799 / $9 pack of 30 purchases |
| Upgrade to Release Pack | Report users who buy the $99 pack |

Research 03, B.5: if the report-card share rate is under 5%, the loop will not carry growth, and outreach must do the work. Treat 5% as a rough line from that research, not a tested threshold.

## Pass bar for the paid pack

Denominator: the first 30 qualified founders you DM (stage 2). Pass if at least 3 of those 30 pay (research 01).

Timing: payments are live about 12-10. A founder who got a DM on day 2 may not be offered the pack until 12-10 or later, so count the full cohort at the day-14 review (12-18). Do not decide before 12-18 unless the kill rule below fires. [If the first 30 DMs are not all out by 12-14, extend the review date and say so.]

## Decisions on 2026-12-18

| Result (first 30 qualified DMs) | Decision |
|---|---|
| 3 or more paid | Pass. Keep going. Raise outreach to 50. Record time per pack and consider moving up the price ladder (research 02 notes $79-149 and Rs 4-7k as the range). |
| 1-2 paid | Ambiguous. Run 20 more DMs and one price test (for example, $79). Review again in 7 days. Do not change the offer and the audience at the same time. |
| 0 paid, but 5+ positive sample reactions | Price or trust problem. Interview 5 of them (15 minutes each) on why not. Then test a smaller offer (for example, 5 posts). |
| 0 paid, fewer than 5 positive reactions | Product or segment problem. Stop selling the pack. Pivot to research 01's option D (job-seeker LinkedIn presence for Indian engineers, low price, volume, Rs 299-599/mo or Rs 999 one-off) or lean on the free card plus the Rs 799 pack for volume. |

## Kill or pause triggers (any time)

- Payments not working for real by 12-12: stop selling, fix, keep sending free samples.
- You are spending more than 3 hours of founder time per pack on average and orders keep arriving: raise the price or narrow the scope before taking more.
- After 20 DMs, zero replies: the message or list is wrong. Stop sending, rewrite the message, check the targeting against 05.
- A platform warns or restricts your account: stop outreach on that platform for the week; do not look for workarounds.
- A buyer says the pack is not in their voice and asks for a refund: honour it and treat it as the most important data you have.

## Other metrics worth watching

- Time to deliver a pack (minutes of your time, not just 24h clock).
- Edits you make per post before sending. If you rewrite more than half, the semi-manual layer is doing the real work, which matters for the product plan.
- Refund and "not me" rate.
- Cost per pack: model/API cost [FILL], payment fees [VERIFY from the live test purchase: Dodo's base fee per research 03 is 4% + 40c, plus extra for subscriptions and international; confirm on the dashboard].
- Source of each paying customer (which post, DM, or community).

## What not to claim

Do not state a customer count, revenue, or testimonial that is not in your own records. If a number is small, post the small number. If you have no buyers yet, say so.

## Honest caveats

- Research 01 says willingness to pay from technical people is weakly evidenced and mostly from sellers in the space. A public HN thread about a $29/month version got replies about trust and none about paying. Treat 3 of 30 as a genuine test, not a formality.
- Research 03 says 100 paying users in 14 days from a cold start is aggressive; a base case of 20-40 is more realistic and applies to a mix of offers, not only the $99 pack. At $99 the likely paid count in 14 days is much smaller, so the 3 of 30 bar is deliberately modest.
