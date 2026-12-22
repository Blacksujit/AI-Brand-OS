# 038: Onboarding journey

Status: APPROVED 2026-12-23. Drawn on the [onboarding canvas](https://claude.ai/artifact/5E9E5QWtocPN58JtGUr711) (private), rows 10 to 18. Build order: `tasks.md`.

Approved 2026-12-23: the bird and its four scenes (canvas rows 6 to 9). Rules: `DESIGN.md`, "The bird".

## Problem
After Google sign-in there is no guided path to a first post. Read from the code on `staging` (9b78379):

| # | Where | What happens today |
|---|---|---|
| 1 | /home first run | Three steps to read and a button, but nowhere to paste. The button opens /try, which looks like the landing page and starts the pitch again. |
| 2 | Sign-in in the middle of a post | The work is kept, but `signIn` is not saved, so the person comes back to a question screen with no welcome, and must find "Write my post" again. |
| 3 | First finished post | Nothing marks the moment. Saving facts sits below sharing and channel versions, and no link leads to /home. |
| 4 | Free count under the post | Says "N fixes left free today". The 3 free rewrites are per account, ever; /home says "They don't expire". A false promise of more tomorrow. |
| 5 | Standard questions | "The AI editor is resting" breaks the no-tech-copy rule. |
| 6 | Sign in after signing out | Google may reuse the last account without asking which one. |

## Journey
One sheet of paper follows the person from paste to post. Each screen has one filled button.

| Screen | Person sees | Button |
|---|---|---|
| A. Landing `/` | Unchanged | Roast it |
| B. Sign in `/login` | What they get: 3 free posts, each line traced to what they said | Continue with Google |
| C. First run `/home` | "You're in, <name>." and an empty sheet to paste a draft or notes, 3 pen boxes for the free posts. Link: "Use a sample" | Mark my draft |
| D. Marked | Their words, marked in red | Fix it |
| E. Question (1 of 3) | Their phrase quoted, one question, one line | Next, then Write my post |
| F. Back from Google mid-post | "You're in, <name>. Your answers are here." with the answers listed | Write my post |
| G. Writing | Their words and the named stages | none |
| H. First post | "Your first post." Each line opens its source. Then: "Keep these N facts for next time?" | Post on LinkedIn |
| I. Second visit `/home` | Post, facts and voice on the desk; 1 of 3 boxes struck | Start my post |
| J. Limit | The unfinished post's answers kept, what Pro adds | Get Pro |
| K. Pro on `/pro/start` | Unchanged (spec 037) | Write your first post |

Where the bird's scenes go: D uses the falling words, H the thread from each line to its source, I the fact cards.
The flight in row 6 is how it moves between them, not a screen.

F does not start writing by itself: that would spend a free rewrite without a tap.
F shows only when the server confirms the session. A failed check counts as not signed in and shows the sign-in screen.
C hands the draft to /try and lands on the marks, so nobody presses twice for the same thing.

## Post waits for its sources
On H, "Post on LinkedIn" is off, with the reason beside it, while the text still holds a number, a name or a whole line
the app could not trace to the person's words. Rewording the line or taking it out turns it on. "Copy text" always works.
Errors use an ink border; red is only for the editor's marks.

## Drawn on the canvas, at 390 and 1440
B, C (empty, filled, text refused), E (first, last), F, G (normal, slow), H (facts not saved, saved, flagged line), I, J,
and errors for sign-in, marking and writing. Tokens and type come from the root `DESIGN.md`. A and K are not redrawn.

## Data and API
No new table or route. `/api/auth/google` adds `prompt=select_account`. The tab's saved flow gains an optional
"waiting for sign-in" mark; a saved flow without it still loads, so work open during the deploy is not lost.

## Not doing
Product tours, tooltips, checklists, signup questions, emails, price or quota changes.

## Done when
- A new account goes from sign-in to a first post without meeting the pitch again or choosing between two buttons.
- Every built screen matches its approved drawing at 390 and 1440.
- Tested: C hand-off, F return, an old saved flow, the Post rule, the count copy for free and Pro, `select_account`.
- Checked signed in and out on staging, with every entry in the mistake ledger walked.
