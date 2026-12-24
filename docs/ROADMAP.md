# Plainspoke roadmap (one page)

Updated 2026-12-25. Product Hunt launch: 26 December 2026, 1:31 PM India (12:01 AM Pacific). Everything built for
launch is live; the open items are the founder's. S5 and S6 wait until after launch; nothing else gets built. This is the only roadmap. Specs live in `specs/0NN-*`; this page says what
is left and in what order. When an item ships, strike it and add the PR number.

## Launch (spec 035, public launch on Product Hunt)

| # | Item | State |
|---|---|---|
| S1 | Sign in with Google to rewrite, 3 free rewrites, model spend cap | shipped #114 |
| S4 | Security headers, CSP report-only | shipped #117; enforce after a day of real visitors with clean `[csp]` logs, so after launch |
| S2 | One paywall, locked /brief preview | shipped #118 |
| S3 | Gumroad self-serve Pro: license key = Pro code | shipped #126, #133; product published. Founder: buy once and use the key |
| QA | Signed-out check of the live site at 390 and 1440 | done 2026-12-25: pages, draft check, questions, wrong Pro key |
| QA | Signed-in check of the live site: Google sign-in and one post, computer and phone | founder |
| S5 | Open-source pages: star, contribute, support (GitHub Sponsors + UPI) | after launch |
| S6 | Launch-grade landing: design board approved before code | after launch |
| S7 | Product Hunt kit: listing copy, images, first comment | shipped #166, #168. Founder: create the draft and set the date |
| R | Release staging to main, prod `WAITLIST_ONLY=false` | done: #130, #159, #169, #171; live on Fly.io (spec 050) |

## Run the product

| Item | State |
|---|---|
| Web analytics on every visit (Cloudflare Web Analytics, free, prod only) | CSP allows it, #121 |
| Daily real-user check: `npm run users:daily`, counts only (sign-ups, rewrites, sales, visits) | shipped #120; sign-ups and waitlist work, the other three need their keys in `frontend/.env.local` |

## Then wrap up

Plainspoke goes into maintenance: fix bugs real users report, answer them, nothing new
without a paying user asking. The next idea gets validated before any code.

## Out of scope until a paying user asks

Post history, more channels, team seats, new payment providers, backend rewrite.
