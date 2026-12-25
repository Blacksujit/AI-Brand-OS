# 13 Daily outreach routine (10 minutes, you send everything)

Nothing here sends, posts or comments for you. LinkedIn bans automation, and a templated comment is the generic writing Plainspoke exists to catch.

## The reminder
Windows Task Scheduler task `PlainspokeOutreach`, weekdays 09:30, runs `C:\Users\Sujit Nirmal\.claude\bin\outreach-reminder.ps1`. It shows a notification and does nothing else. Remove it: `schtasks /delete /tn PlainspokeOutreach /f`.

## The batch (you say "outreach batch" to Claude)
You bring, from LinkedIn, in the chat: 5 to 10 posts by consultants posted in the last hour or two (paste the text and the author's first name; I cannot open LinkedIn). Claude returns:
1. One comment per post: adds a concrete point or fix from the post itself, no flattery, no pitch, no link. Skip a post if there is nothing real to add.
2. Up to 5 personal messages for people on the local shortlist (`C:\Users\Sujit Nirmal\plainspoke-consultant-shortlist.csv`, never in the repo): the introduction ask from `12-intro-ask-and-comments.md`, changed per person.
3. A tag for each: use `?ref=` tags that name a post or channel, never a person (spec 021).

You edit, then send by hand. Weekly: run `npm run waitlist:counts` from `frontend/`.

## Stop rule
After 3 weeks, if fewer than 10 named people have talked to you, change channel or audience (strategy 11, section 9).
