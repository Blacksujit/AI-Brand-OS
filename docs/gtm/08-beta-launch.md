# 08 - Beta launch: post, DM, checklist (2026-12-10)

Drafts. Nothing here has been sent. Replaces #4 in 03 and the pack offer in 04 for the beta.
Claims checked against `frontend/features/offer/content.ts` on 2026-12-07; if that file changes, recheck.
[FILL] is something only you know. Delete any line you can't fill honestly.

## 1. LinkedIn post

<!-- post:start -->
I'm opening the beta of Plainspoke today.

You paste a LinkedIn draft. It marks the phrases that could have come from anyone, then asks you two or three questions about the vague parts. Your answers go into the rewrite.

Under the result, each sentence shows where it came from: your draft, your answer, or a fact you saved earlier. If a number or name turns up that you never gave it, it gets flagged so you can check it before you post.

I ran this post through it too. My first draft scored [FILL: before]. This one scores [FILL: after].

[FILL: one or two sentences on why you built it. A real moment.]

Three fixes a day are free, with no signup. It's a beta, so some of it will be wrong. If it gets your post wrong, send me the sentence.
<!-- post:end -->

First comment: "https://plainspoke.sujit.top. Your text goes to Google's Gemini to be rewritten, or to Groq when Gemini is busy, so leave out anything confidential."

Fill the scores from your own run on the site. Don't reuse the score of this template.

## 2. DM to a consultant

One person, one message. Name a real post of theirs. Two follow-ups at most.

> Hi [NAME], I read your post about [FILL: their post, and the detail you liked].
>
> I'm building Plainspoke. It asks you two or three questions about a draft and rewrites it using your answers, then shows where each sentence came from. I'm looking for a few consultants who post on LinkedIn to try it and tell me where it fails.
>
> Here's a free Pro code that works until [FILL: last day]: [CODE]
> https://plainspoke.sujit.top
>
> To use it, fix any post, then tap "Already paid? Enter your Pro code" under the result. You haven't paid anything, that's just what the button says. After the last day you're back on the free plan.
>
> One warning: the text goes to Google's Gemini, or to Groq when Gemini is busy, so please don't paste client secrets.

Follow-up after 3 days:

> Did you get a chance to try it on a draft? If the rewrite was bad, that's the part I'd most like to see.

## 3. Pro codes: `STUDIO_ACCESS_CODES`

Format: `CODE:limit[:YYYY-MM-DD]`, separated by commas. Every code below is made up.

    WEEK-EXAMPLE1:50:2026-12-17,MONTH-EXAMPLE2:200:2027-01-10,YEAR-EXAMPLE3:2400:2027-12-10

- The date is the last day the code works, in UTC (it stops at 05:30 IST the next morning).
- The limit is for the whole life of the code and never resets by month. A yearly code needs 2400 (200 x 12).
- The count is kept in Upstash and survives redeploys once the settings in section 5 are live. Until then, or while
  Upstash is down, it is kept in memory and a redeploy or cold start resets it. The date holds either way.
- Changing a code's text starts a new count. Changing its limit or date keeps the count, as long as the old date was
  less than 7 days ago.
- An entry with a bad limit or date is skipped without an error. Try each new code once on the site.
- One code per person, hard to guess, never in git or a screenshot. Letter case doesn't matter.
- Without a date, a code never expires. Put a date on every free week code.
- Leave ended codes in the list: the site can then say "your Pro period has ended" instead of "isn't working".
- Netlify needs a new deploy before a changed variable takes effect.

## 4. Launch-day checklist

Passed on production on 2026-12-07, on both plainspoke.sujit.top and plainspoke.netlify.app:

- [x] Flow, paywall and pricing at 1440 and 390 with the model mocked: 42/42 on each site.
- [x] One real free run per site (390 on sujit.top, 1440 on netlify.app): roast, questions, rewrite, sentence sources,
      facts and voice still there after a reload, Pro panel only on a tap, `/brief` without a code.
- [x] All three payment QRs decode, with 499, 4990 and 2999 INR (repeated 2026-12-09).
- [ ] Seen once: sujit.top showed the standard questions because the model call failed. The next 6 calls were fine.

Not tested on production: a real Pro code, a real Monday brief, a real payment.

Your steps, in order:

1. Merge the ended-code fix (branch `fix/ended-code-free-fixes`) before any week code ends.
2. The first ₹499 test, from the pay button, was declined "for security reasons" on 2026-12-09; the button is gone.
   Test again from someone else's phone: ₹499 to the typed UPI ID, then the QR scanned from another screen. Send the DMs
   only after one has arrived. If both are declined, the site needs a merchant UPI ID first.
3. Put the real codes in `STUDIO_ACCESS_CODES`, remove the QA code, redeploy.
4. With one real code: fix a post, check the X and Threads versions, write one Monday brief.
5. Check whether the Gemini project has billing on. Google requires it for users in the EEA, UK and Switzerland.
6. Read the privacy policy once as a customer would.
7. Run your own post through the site, fill in the two scores, publish, add the first comment.
8. Send the DMs, one code each. Write down who got which code.

## 5. Usage counts: settings (spec 009)

Set these in Netlify, each with a different value for production and for deploy previews where the table says so.
Never in git or a screenshot.

| Variable | Production | Deploy previews |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | From the Upstash database page, REST API | Same |
| `UPSTASH_REDIS_REST_TOKEN` | Same page. Not the read-only token | Same |
| `QUOTA_NAMESPACE` | `live` | `preview` |
| `QUOTA_HASH_SECRET` | A long random value. Changing it resets every count | A different one |
| `EDGE_SECRET` | Leave empty until the Cloudflare rule exists | Any test value |

- If any of the first four is missing, counts stay in memory. With only some set, the log names the missing ones.
- `[quota] counting in memory` in the Netlify logs means Upstash failed for that request. The customer still got a post.
- `EDGE_SECRET` must equal the value the Cloudflare rule puts in `x-plainspoke-edge`. If they differ, visitors to
  plainspoke.sujit.top can end up sharing one free allowance.
- After any Cloudflare change, test again: two networks (home and mobile data) must get separate free fixes.

To roll back, empty the variable and redeploy: `UPSTASH_REDIS_REST_URL` puts counts back in memory, `EDGE_SECRET` puts
addresses back to how they were read before.
