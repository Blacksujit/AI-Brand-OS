# 14 Validation sprint (2026-12-18 to 2027-01-01)

Approved 2026-12-18. Evidence and reasoning: `docs/research/10_PROBLEM_VALIDATION.md`.
This file replaces the offer in `11_GTM_STRATEGY.md` section 5 for these two weeks. The daily routine in `13_DAILY_OUTREACH_ROUTINE.md` still applies; the messages below replace its pitch.

No new product code is needed. You send every message by hand. Nothing is automated on LinkedIn.

## 1. The question this answers
Will people who sell services pay to post every week from their own real work, with every line traced to what they said? Or do they not care enough about being specific to pay?

## 2. Who to contact
| Group | Count | Where from | Filter |
|---|---|---|---|
| A. Warm sellers | 40 | Your LinkedIn connections export (local shortlist, never in the repo) | Sells their own services: independent tech consultant, fractional CTO/CMO, dev-shop or agency founder, freelance designer or marketer with clients. Has posted at least once in the last 2 months. |
| B. Ghostwriters and small agencies | 10 | Public LinkedIn profiles with "ghostwriter" or "LinkedIn content" in the headline | Writes for clients now. Public contact only. |

Not in scope: engineers employed at companies, students, recruiters, life or wellness coaches.

## 3. The offer
**Founding seat, Rs 999, paid once by UPI.** It includes:
- 4 weekly 15-minute sessions with you: "what happened at work this week?" You run Plainspoke live and they leave with a finished post.
- Every line in the post shows which of their answers it came from. Anything not traced is flagged.
- 12 months of Plainspoke with their facts kept for next time.

Pay link: `https://plainspoke.sujit.top/pay/founding-pro` (the existing Rs 999 page; no code change. The page describes the 12-month seat only; the sessions are promised in your message, so say them in writing there). Record each payment with its UTR.

Price check, week 2: offer the next 10 people Rs 1,999 instead of Rs 999 with the same contents. Compare how many say yes.

## 4. Messages (edit for each person; never send them unchanged)
Rules: one person, one message. Mention something real from their profile or a post. No links in the first message. No "AI slop". Never quote a reach-penalty number.

**A1, warm seller (first message)**
> Hi {name}, saw your post about {specific thing}. Quick question, not a pitch: how long did that one take you to write, and what nearly stopped you from posting it?

**A2, after they reply**
> That's useful, thanks. I'm running a small test: once a week we talk for 15 minutes about what actually happened in your work, and you leave with a post where every line comes from what you said, nothing made up. Four weeks for Rs 999. Want to try the first one on something from this week?

**B1, ghostwriter or agency**
> Hi {name}, you write LinkedIn posts for clients. When a client approves a draft, how do you show them it's their story and not something you or a tool filled in? I've built something that shows which of the client's answers each line came from. Would you try it on one client post this week, free?

**B2, after a ghostwriter pilot**
> Did the source view help with that client's approval? If it saved you a round of edits, a seat is Rs 999 for 12 months while we're testing. If it didn't, tell me what was missing.

## 5. Problem interview (5 people, 20 minutes, no pitch)
Ask about the last thing they actually did, not what they would do.
1. Walk me through your last LinkedIn post. When did you write it, and how long did it take?
2. What nearly stopped you from posting it?
3. When did you last mean to post and didn't? What happened?
4. Have you paid for help with posts: a tool, a writer, a course? What made you stop, or keep going?
5. What did your posting get you in the last 3 months? Clients, calls, nothing?
6. (Only at the end) Do you worry a post sounds generic? What do you do about it?

Write down their exact words. Count it as unprompted only if they raise genericness or "not knowing what to say" before question 6.

## 6. The 15-minute session (how to run it)
1. Two minutes: "What happened at work this week? A client, a fix, a mistake, a number."
2. Paste their answer into Plainspoke /studio as the draft, or have them talk while you type.
3. Answer the questions it asks, in their words.
4. Read the rewrite aloud with its source chips. Remove anything they wouldn't say.
5. They post it, or not. Ask: "Same time next week?" Book it before ending the call.

## 7. Log (local file, outside the repo)
`C:\Users\Sujit Nirmal\plainspoke-sprint-log.csv`, one row per person:
`date, group (A/B), first_name, ref_tag, msg_sent, replied, interviewed, offered_price, paid (UTR), session1, session2_showed, posted, what_it_got_them, exact_quote`

Do not commit this file; it holds people's names.

## 8. Day by day
| Days | Do |
|---|---|
| 1-3 (Dec 18-20) | Build both lists. Send A1 to 15 a day and B1 to 10 in total. Post the before-and-after (section 9). |
| 4-7 (Dec 21-24) | Reply with A2. Hold the 5 interviews. Run first sessions with anyone who paid. |
| 8-10 (Dec 25-27) | Second sessions. Switch new offers to Rs 1,999. Ghostwriter follow-ups (B2). |
| 11-14 (Dec 28-Jan 1) | Last sessions and offers. Fill in the log. Read out the result (section 10). |

## 9. The one public post
A before-and-after from your own week: your first draft beside the traced version, with the source shown for each line. Say what you're testing and ask anyone who sells services to message you. No score, no "AI slop", no reach numbers.

## 10. Read-out on 2027-01-01
| Result | Then |
|---|---|
| 3 or more paid AND 2 or more turned up and posted in week 2 AND 3 of 5 interviews raised genericness unprompted | Pass. Open the paid weekly routine as the product; build the weekly prompt next (spec it first). |
| Ghostwriters: 2 of 10 took the pilot and 1 paid | Ghostwriter seat passes on its own; spec a shareable source view. |
| 0-1 paid from 40 asks, OR interviews rank time, consistency or leads above being specific | Kill the specificity pitch. Rebuild as a consistency service or sell to ghostwriters. |

Free score use does not count as a pass at any level.

## 11. Never say
"LinkedIn cuts AI posts by X%", "LinkedIn detects AI with 94% accuracy", "undetectable", "humanize", "beats AI detectors", "proves it's human", guaranteed reach or leads, "first" or "only", or "slop" about the person's own writing. The reasons are in research 10, "Claims the marketing must never make".
