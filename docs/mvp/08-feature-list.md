# 08 Plainspoke feature list (2026-12-14)

One page that lists every feature, who it is for, what it must do, where the spec is, and its state. It is built from the specs in `specs/`, the git log of `main`, and `docs/BETA_PROJECT_MAP.md` (local file, not on main). "Built" means code is on main. "Verified" means I saw evidence of a real check; where I only read a doc, it says so. Nothing here was re-tested today.

## 1. Product in one paragraph
Plainspoke is for consultants and coaches who post on LinkedIn to win work. They paste a draft, it marks generic phrases, asks what really happened, and writes a version from only their answers, showing where each sentence came from. It can be wrong and says so. Product is hidden behind a waitlist and invite codes (spec 017, 018).

## 2. Who needs what (requirement gathering)
| User | Need | Feature that answers it |
|---|---|---|
| Consultant who posts weekly | Know why a draft reads generic | Roast, marks, Slop Score |
| Same | Fix the post without invented facts | Fix it: questions, fact-only rewrite, source per sentence |
| Same | Not retype the same facts every week | Fact vault |
| Same | Posts that sound like them | Voice fingerprint |
| Same | Something to post on a busy week | Monday brief |
| Visitor | Understand the product without signing up | Waitlist page, sample card |
| Founder (operator) | Control who gets in, take payment, see counts | Invite gate, UPI pay pages, usage counts |
User evidence so far: none from paying users. The pilot (`docs/gtm/pilot-5-consultants.md`) has no recorded results. Do not read this list as validated demand.

## 3. Features
Status key: Live = on main and used in the flow. Hidden = on main, behind the gate. Parked / Draft = not on main or not approved to build.

### 3.1 Core flow
| # | Feature | Spec | Key requirements (from the spec) | State |
|---|---|---|---|---|
| F1 | Junk filter (is this a post?) | 002 | One verdict per paste (`post`, `not-english`, or a refusal reason); same text, same verdict; when unsure return `post`; refusal shows one plain line; no model call on refusal | Built (#4). Fixtures kept |
| F2 | Roast, Slop Score, share card | pre-existing, 008 | Score marks generic phrases, knows common sayings; share card and `/r` page; one score shown | Built (#34 single score, #44 paper share card). Signed share card never seen live |
| F3 | Model judge with honest fallback | 015 | Prompt in `lib/prompts/judge.ts`; every span a verbatim substring; result says `ai` or `rules-only`; failure releases the quota turn | Built (commits 0aceff1, c78ddbd). Fallback copy and retry checked in a browser on staging 12-15 with the model mocked down (015 T011). Eval set labelled by Claude (67% vs 17%, 3% flips per the handover); founder spot-check pending (029 S8); not independent validation |
| F4 | Fix it: questions then rewrite | pre-existing | Two to three questions about what happened; rewrite uses only answers; Previous-question button (#37) | Built, checked live 12-13 |
| F5 | Source per sentence | 003 | Every sentence shows its source; unsourced marked red "check this"; voice examples are never a source; invented names flagged | Built (#10), tasks 26/26. Untraced names now say "name", not "number" (#75, staging) |
| F6 | Fact vault | 001 | Each answer becomes a fact in the browser; no duplicates; view, edit, delete; at most 12 facts per request | Built (#8), tasks 31/32 (one unchecked, not found out which) |
| F7 | Voice fingerprint | 007 | Voice from the user's own posts guides style, never facts | Built. Not part of the evidence gate |
| F8 | Monday brief | 004 | Three questions chosen without a model call; post only from answers and facts; needs a valid code; costs one fix | Built (#14). Linked after first rewrite only (#39) |
| F9 | X and Threads versions (Pro) | pre-existing | Channel versions for Pro codes | Built |
| F23 | Client workspaces ("Writing for") | 033 | Each person a consultant or ghostwriter writes for has their own facts, voice and drafts; adding needs an access code; "Me" keeps the old data; remove deletes only that person's data on this browser | Built (#95, staging). Checked on staging 12-18 at 390 px: rewrite as a client saved facts only to her vault, switch and remove worked, no console errors |

### 3.2 Access, money, counts
| # | Feature | Spec | Key requirements | State |
|---|---|---|---|---|
| F10 | Waitlist page and API | 017 | Email plus note stored in Supabase; duplicate looks identical; honeypot; rate limit; no email in logs | Built and live (#35) |
| F11 | Invite gate on `/try` | 018 | Access code per person; httpOnly cookie, code not stored in cookie; wrong code 401; rate limit | Built and live (#36) |
| F12 | Offer and UPI pay pages | 018, 010 | Pro Rs 149 / 30 days; Founding seat Rs 999 / 12 months (10 seats, cap by hand); UPI only; sale recorded only with UTR | Built. No real payment from a second device verified. Cap is manual |
| F13 | Pro and invite codes | 018 | `STUDIO_ACCESS_CODES` raise quotas; `INVITE_CODES` only open the gate | Built |
| F14 | Usage counts that last | 009 | Counts survive redeploys in Upstash; per-visitor daily quotas | Built. Staging env set and checked 12-14 (Upstash namespace live-staging). Made-up X-Forwarded-For still resets a count on staging and production until EDGE_SECRET (029 S6) |
| F15 | Checkout automation (Dodo) | 010 | Provider checkout, webhooks | Parked: Dodo verification failed, files untracked, not approved |

### 3.3 Waitlist-phase pages and look
| # | Feature | Spec | State |
|---|---|---|---|
| F16 | Waitlist sample card (red pen animation) | 019, 020 | Built (#43). The "try it on your draft" box was removed (#51) |
| F17 | Paper theme, Anton and Caveat, pricing sheet, invite gate on paper | 020 | Built (#42 to #49) |
| F18 | Copy rules: no vendor names, "generic phrases", no em dashes | 019, memory rules | Applied (#38, #46, #50). Privacy page still names providers on purpose |

### 3.4 Not building now
| # | Feature | Why |
|---|---|---|
| F19 | Learns from your edits | 013: draft; needs five real paired examples and a POC that cuts word-edit distance by 20% or more, else drop |
| F20 | plainspoke-lint (open source) | 014: parked after the README ranking POC failed |
| F21 | Talk it out | Parked; PR #21 closed |
| F22 | Accounts and server sync | Not promised; vault and voice live in one browser, JSON export is the backup |

## 4. Known gaps (carry into any plan)
- No account: clearing the browser loses the vault and voice.
- Pro codes are issued by hand after checking each UPI payment.
- Signed share card and waitlist done state were never viewed live.
- Judge labels not spot-checked by the founder.
- "Powered by Netlify" badge covers the footer Contact link at 390 px (Netlify site setting).
- Sentences split at every full stop, so "Dr. Kale" shows as two sentences with their own sources (`lib/sources/text.ts`).

## 5. Marketing-phase items
All five shipped: P1 #54 (spec 021), P2 #55, P3 #58 (spec 024), P4 median first byte 0.79 to 0.91 s on 12-18 after the Cloudflare rule fix, P5 #56.
| # | Item | Why | Smallest done-when |
|---|---|---|---|
| P1 | `ref` source on waitlist rows | See which post or person brought each signup | A signup via `?ref=x` stores `x`; no change for a missing ref; no new personal data |
| P2 | Weekly counts script | Counts in one place without opening Supabase | `npm run` command prints signups by source, offers, payments for a week; reads, never writes |
| P3 | Founding seat page terms and seat counter | Terms say "no refunds, try it on your draft first"; counter by hand | Page shows seats left from one config value; copy reviewed by you |
| P4 | TTFB fix | Pages feel slow | Five curl runs per page under 1 s median after the Cloudflare change |
| P5 | Cleanup | Delete unused `quick` prop | Tests and lint still pass |

## 6. How to keep this list true
Each time a PR merges, change the row's state and date in the same PR. A row is "Verified" only when a real check is recorded in the PR or HANDOVER.md.
