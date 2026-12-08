# Tasks: The score knows common sayings

- [x] T001 Failing tests: US1 #1 to #4, the 24-point cap, no double count, same scores for posts without sayings
- [x] T002 `sayings.ts`, the new signal, and apostrophe matching in scoring, marks and question quotes
- [x] T003 Move every caller to `slopReport`; test that live, roast, rewrite and voice scores agree
- [x] T004 Standard roast line and question for a saying; standard text at 0 claims only what was checked (US2 #2)
- [x] T005 Score 0 screen: message and one Fix it button (US2 #1, #3)
- [x] T006 Run the list on at least 1,000 Hacker News comments, read every hit, cut bad entries, record the numbers here
- [x] T007 Time the scorer at maximum post length, before and after
- [x] T008 Scores of the 18 test posts, before and after, in a table here
- [x] T009 Tests, lint, types, build; look at 0 and above-0 screens at 390 and 1440, light and keyboard use
- [ ] T010 Draft PR with `scripts/pr.sh`; merging needs the founder's OK

## Results, 2026-12-08

- T006: 6,846 Hacker News comments from 2021. The first list (64 sayings) had 3 hits, one plainly wrong ("Can we really
  trust the process"). For each saying, up to 3 real uses found by search were also read, and 19 sayings were cut because
  people use them in ordinary sentences or argue with them. The final 45 have 1 hit ("actions speak louder than words").
  These are not LinkedIn posts, so the rate on customers' posts is unknown.
- T007: 3,000 characters: 0.20 ms before, 0.40 ms after, in Node on the dev machine.
- T008: 18 made-up test posts, 10 at score 0 before, 4 after. No score went down.

| Post | Before | After |
|---|---|---|
| Excited to share (GST checklist) | 16 | 16 |
| Hot take: free pitches | 0 | 0 |
| Leaving Kaveri Logistics | 8 | 16 |
| Consistency is key in sales | 0 | 16 |
| Hiring in Indore | 0 | 8 |
| Shut down my studio | 0 | 16 |
| Customer is always right (founder's test) | 0 | 8 |
| Work-life balance | 8 | 8 |
| Incredible milestone | 16 | 16 |
| Leadership is not about titles | 16 | 16 |
| Pricing for consultants | 8 | 8 |
| Networking | 0 | 0 |
| Data-driven | 16 | 16 |
| First startup failed | 0 | 8 |
| Remote work | 0 | 0 |
| Customer experience | 0 | 0 |
| Hiring the right people | 8 | 8 |
| AI is revolutionizing | 0 | 8 |

- T009: built app without model keys, Chromium at 390 and 1440, Fix it pressed with the keyboard. At 0 the one Fix it
  button is on the first screen at both widths. Not checked: a real phone, an AI-written roast at 0, the deploy preview.
