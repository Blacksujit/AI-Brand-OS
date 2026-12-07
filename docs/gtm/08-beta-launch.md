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

I'm an engineer. I wanted to start making content, but I was scared to turn on the camera and talk for a reel. So I started building a way to put my own words out there without one.

Three fixes a day are free, with no signup. It's a beta, so some of it will be wrong. If it gets your post wrong, send me the sentence.
<!-- post:end -->

First comment: "https://plainspoke.sujit.top. Your text goes to Google's Gemini to be rewritten, so leave out anything confidential."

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
> One warning: the text goes to Google's Gemini, so please don't paste client secrets.

Follow-up after 3 days:

> Did you get a chance to try it on a draft? If the rewrite was bad, that's the part I'd most like to see.

## 3. Pro codes: `STUDIO_ACCESS_CODES`

Format: `CODE:limit[:YYYY-MM-DD]`, separated by commas. Every code below is made up.

    WEEK-EXAMPLE1:50:2026-12-17,MONTH-EXAMPLE2:200:2027-01-10,YEAR-EXAMPLE3:2400:2027-12-10

- The date is the last day the code works, in UTC (it stops at 05:30 IST the next morning).
- The limit is for the whole life of the code and never resets by month. A yearly code needs 2400 (200 x 12).
- The count is kept in memory, so a redeploy or cold start can reset it. The date still holds.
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
- [x] All three payment QRs decode on both sites, with 499, 4990 and 2999 INR and one UPI ID (again after the price change).
- [ ] Seen once: sujit.top showed the standard questions because the model call failed. The next 6 calls were fine.

Not tested on production: a real Pro code, a real Monday brief, a real payment.

Your steps, in order:

1. Done 2026-12-07: ended-code fix (#17) and free fixes for used-up codes (#18).
2. Pay ₹1 from a second phone with the test QR (same UPI ID as the site) and check that it arrives with the right name.
3. Put the real codes in `STUDIO_ACCESS_CODES`, remove the QA code, redeploy.
4. With one real code: fix a post, check the X and Threads versions, write one Monday brief.
5. Check whether the Gemini project has billing on. Google requires it for users in the EEA, UK and Switzerland.
6. Read the privacy policy once as a customer would.
7. Run your own post through the site, fill in the two scores, publish, add the first comment.
8. Send the DMs, one code each. Write down who got which code.
