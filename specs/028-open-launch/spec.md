# 028 Launch trigger, invite follow-through, roast wording

Status: A approved and built 2026-12-14. B waits on the founder questions at the end. C is recorded only.

## Founder decisions (2026-12-14)
- No open launch yet. `WAITLIST_ONLY` stays `true` in production. The trigger to open is the first 3 paying customers (stretch: 10).
- The roast must stop calling people's posts AI (repo rule: say "generic phrases", never call a person's post AI).
- Question raised: does anyone who joins the waitlist actually get an invite?

## Finding: invites are not followed through
- On signup the page says "You're on the list. We'll email you when your invite is ready." Nothing in the code sends anything. Invites are manual: one code from `C:\Users\Sujit Nirmal\plainspoke-invite-codes.txt` (12 codes, all in Netlify `INVITE_CODES`), emailed by the founder using `docs/gtm/10_BETA_INVITE_DRAFT.md`.
- `npm run waitlist:counts` on 2026-12-14: 3 signups, week of 2026-12-07, all source `web`. The handovers record no invite sent to any of them. None came from the outreach emails (`em-*` tags) yet.
- Those 3 people are the shortest path to the trigger: invited user -> uses it on their own draft -> pays by UPI.

## A. Roast wording (approved, build now)
1. `lib/prompts/roast.ts` system prompt: the judge roasts "generic, filler-heavy posts", not "posts that read like AI wrote them". Add the rule: never say AI, bot, robot, ChatGPT or machine-written about the post or its writer.
2. Fallback lines in the same file: the label "Stock AI phrases" becomes "Stock phrases". This label is shown to users, so it changes. Internal detector names stay unless they are shown.
3. `lib/roast/band.ts`: the 🤖 emoji on "Certified slop" is replaced (proposal 🧽), and "Mostly you, a bit of robot" becomes "Mostly you, a bit of filler".
4. `features/roast/components/ShareBar.tsx`: share text drops 🤖.
5. Tests: the roast system prompt, every shown fallback line, every band title and the share text contain none of: AI, bot, robot, ChatGPT (whole-word, case-insensitive). The test fails on today's code.
Not changed: the product name "Slop Score" and the pricing FAQ "Will the rewrite sound like AI?". That FAQ answers a buyer's question about our output, not about their post.

## B. Invite follow-through (needs founder yes)
Zero paid tools and the sender-domain SPF fix is deferred, so there is no automated email. Proposal:
1. The founder emails invite codes by hand from personal Gmail (as with outreach), using the existing invite draft. First batch: the 3 current signups, this week.
2. The signup confirmation tells the truth about timing. "We'll email you when your invite is ready." becomes "We read every signup and send invites by hand, usually within 2 days." Founder to confirm the 2 days, because it is a promise.
3. Invites are tracked outside the repo in the same tracker as outreach (`D:\plainspoke-outreach\contacts.csv`, columns: email tag, invited date, code id, used, paid), never emails in git. Codes stay one per person, so a leaked one can be removed.
4. When fewer than 3 unused codes are left, generate more and add them to `INVITE_CODES`. A Netlify env change needs a rebuild.
I can draft each invite as a Gmail draft (as done for outreach); the founder sends.

## C. Launch trigger (record only, build later)
- Trigger: 3 UPI payments matched to a UTR. `FOUNDING_SEATS_TAKEN` (spec 024) already has to be bumped per sale, so that counter is the record.
- When the trigger is met, a follow-up spec covers the open-mode work drafted earlier: one `isOpenLaunch` switch, header "Waitlist" -> "Try it", `/waitlist` open variant that keeps `?ref=`, and the pre-flip checks (all four Upstash quota settings set in Netlify, then `WAITLIST_ONLY=false` + redeploy, live run, quota refusal on the 4th fix).
- Nothing in this PR changes what the waitlist shows.

## Local QA record (2026-12-14, WAITLIST_ONLY unset, dev server)
Passed: paste -> roast -> 3 questions -> rewrite (every sentence traced to an answer) -> share/post links -> vault save (3 facts) -> `/brief` asks for a Pro code with answers kept -> `/pricing`. Production `/`, `/try`, `/pricing`, `/brief`, `/waitlist`, `/pay/{pro-month,founding-pro,done-for-you}` return 200. Local `/pay/*` 500 is a Next dev worker crash, not a production fault.
Open items: "Sheets" (as in Google Sheets) is flagged as a name before posting, a harmless false positive. The beta feedback link shows the founder's personal Gmail.

## Founder answers (2026-12-14)
1. B2: yes, "usually within 2 days" ships as written.
2. B: yes, I draft the invites as Gmail drafts and the founder sends them.

## Founder questions
1. B2: is "usually within 2 days" a promise you can keep, or should the line give another timeframe?
2. B: OK for me to draft the 3 invite emails as Gmail drafts for you to send?
