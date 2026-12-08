# Feature Specification: Usage counts that last

**Feature**: 009-usage-counts
**Created**: 2026-12-08
**Status**: Approved by the founder 2026-12-08. The store is Upstash Redis, not Netlify Blobs (plan, ADR-001)
**Input**: Audit of 2026-12-08: free limits and paid-code counts live in server memory.

## Purpose

We sell "200 fixes a month" for 499 rupees against 3 free fixes a day. Today neither number holds:

- **Counts disappear.** They live in one server's memory (`MemoryQuotaStore`). A restart or deploy sets them
  to 0, and two servers running at once each keep their own count.
- **Anyone can skip the free limit.** Tested 2026-12-08 on the PR #24 preview with four rewrites sent from one
  computer, each with a made-up `x-forwarded-for` address:

  | Address sent | Fixes left |
  |---|---|
  | 203.0.113.1 | 2 |
  | 203.0.113.1 | 1 |
  | 203.0.113.2 | 2 (a new allowance) |
  | 203.0.113.1 | 0 |

- **Requests at the same moment can pass the limit** (from reading the code, not tested). The count is checked
  before the AI writes and raised after, so several requests can all see "1 left".

The cost is not only lost sales. All visitors share one daily Gemini limit, so one person skipping the free
limit can stop rewrites for paying customers.

## User stories

### US1 (P1): A paid code keeps its count
1. Given a code with 200 fixes and 12 used, when the site restarts or is redeployed, then 188 are left.
2. Given a code used on two devices, then both draw on the same count.
3. Given a rewrite that fails, then no fix is used.

### US2 (P1): The free limit holds
1. Given 3 free fixes used today, when the site restarts, then the visitor still has 0 left until the next UTC day.
2. Given a request with a made-up address header, then it counts against the sender's real address.
3. Given 1 fix left and 5 requests at the same moment, then at most 1 is written.

### US3 (P1): A broken counter never blocks a customer
1. Given the store is down or slow, when a visitor or customer asks for a rewrite, then it is still written. The
   limit falls back to today's in-memory count, and one log line says so.

## Requirements

- FR-001: Counts for fixes, Monday briefs, roasts and Studio survive restarts and deploys, and are shared by all
  servers. Fixes and briefs keep drawing on one allowance (spec 004). Roasts and Studio keep their own.
- FR-002: Limits, prices, messages and the API responses don't change.
- FR-003: A use is reserved before the AI is called and given back if the rewrite fails. If a server dies
  in between, that one use may be lost.
- FR-004: The visitor's address comes only from a source the visitor can't set. `plainspoke.sujit.top` runs
  through Cloudflare and `plainspoke.netlify.app` does not, so:
  - the address Netlify sees may be Cloudflare's, shared by many visitors, and can't be used alone;
  - Cloudflare's visitor header is trusted only when the request really came through Cloudflare.
- FR-005: IPv6 visitors are counted per /64 network, because one home connection can change address freely inside it.
- FR-006: Addresses and codes are stored only as keyed hashes, with a number. No post text, answers or emails.
- FR-007: Daily counts are deleted within 7 days. Code counts are kept while the code works.
- FR-008: Previews and local runs never read or change live counts.
- FR-009: The store adds no monthly cost and has a time limit, so the 20 and 30 second routes still finish in time.
- FR-010: The privacy page says what is kept and for how long, in the same PR.

## Where the counts are kept (founder's decision)

> Out of date: Netlify advises against counters on Blobs. See ADR-001 in [plan.md](./plan.md).

| | Netlify Blobs (recommended) | Upstash Redis, free plan |
|---|---|---|
| New account or key | None; we already host there | New account and a secret key |
| New company handling data | No | Yes, added to the privacy page |
| Adding 1 safely | No built-in counter: write only if unchanged, else retry | Built in |
| Old counts | We delete them | Expire by themselves |
| Free limit | Not a separate item on Netlify's credits page | 500,000 commands a month |

Blobs fits because traffic is small and it adds no new company. The counter sits behind the existing `QuotaStore`
interface, so moving to Redis later is a contained change.

**To prove before building on it**: Blobs works from our Next.js 14 routes (Netlify's page doesn't cover this),
and the current package needs Node 22.12 or newer, so the Node version on Netlify must be checked.

## What changes for existing users

- Codes already in use start again at 0 used, once. No earlier count exists to carry over.
- People who share one internet address (an office, a mobile network) share 3 free fixes a day. That is already
  the rule, but restarts often hid it. More people may see "That's today's free fixes".
- Each rewrite gets a little slower, by the time of the store calls. To be measured.

## Success criteria

- SC-001: On a preview: use 2 fixes, redeploy with the store kept, and 1 is left.
- SC-002: The four-request test above, repeated on both addresses, gives 2, 1, 0, then a refusal.
- SC-003: 10 requests at once with 1 fix left: at most 1 is written. Run against the real store, not a fake.
- SC-004: With the store forced to fail and to hang, a rewrite is still written within the route's time limit.
- SC-005: Two people on different networks, both using `plainspoke.sujit.top`, get separate allowances.
- SC-006: Added time per rewrite is measured and written in the results.

## Out of scope

Accounts, automatic code delivery, a "fixes left" page, limits on the questions route (it has none today),
limits on guessing codes, and joining the Studio and fix allowances of one code. The questions route also
uses the shared Gemini limit, so it is the next gap to close.
