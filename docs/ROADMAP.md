# Plainspoke roadmap (one page)

Updated 2026-12-21. Feature freeze (founder, 2026-12-21): S3, then signed-in staging QA, then R, then S7.
S5 and S6 wait until after launch; nothing else gets built. This is the only roadmap. Specs live in `specs/0NN-*`; this page says what
is left and in what order. When an item ships, strike it and add the PR number.

## Launch (spec 035, public launch on Product Hunt)

| # | Item | State |
|---|---|---|
| S1 | Sign in with Google to rewrite, 3 free rewrites, model spend cap | shipped #114 |
| S4 | Security headers, CSP report-only | shipped #117; enforce after a day of clean `[csp]` logs |
| S2 | One paywall, locked /brief preview | shipped #118 |
| S3 | Gumroad self-serve Pro: license key = Pro code | routes + Buy on Gumroad button in this PR; set env, turn on license keys, publish product |
| QA | Signed-in staging check of /home, sign-in, paywall at 390 and 1440 | after S3 |
| S5 | Open-source pages: star, contribute, support (GitHub Sponsors + UPI) | after launch |
| S6 | Launch-grade landing: design board approved before code | after launch |
| S7 | Product Hunt kit: listing copy, images, first comment | after R |
| R | Release staging to main, prod `WAITLIST_ONLY=false` | after QA; founder OK at release |

Also on staging, not yet released: signed-in /home workspace #122, landing header #124,
before-and-after share card #125.

## Run the product

| Item | State |
|---|---|
| Web analytics on every visit (Cloudflare Web Analytics, free, prod only) | CSP allows it, #121 |
| Daily real-user check: `npm run users:daily`, counts only (sign-ups, rewrites, sales, visits) | to do |

## Then wrap up

Plainspoke goes into maintenance: fix bugs real users report, answer them, nothing new
without a paying user asking. The next idea gets validated before any code.

## Out of scope until a paying user asks

Post history, more channels, team seats, new payment providers, backend rewrite.
