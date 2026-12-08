# Implementation Plan: Usage counts that last

**Spec**: [spec.md](./spec.md) | **Status**: approved by the founder 2026-12-08, with Upstash
**Branch**: `009-usage-counts` from `origin/main`

## ADR-001: Upstash Redis, not Netlify Blobs (changes an approved decision)

The founder approved Blobs on 2026-12-08, on Claude's recommendation. While planning, Netlify's own guidance for
Blobs turned out to say: "Don't build counters, balances, or read-modify-write logic on a blob key, even with
`onlyIfMatch` retries." Paid counts are exactly that.

| Store | Verdict |
|---|---|
| Netlify Blobs | Rejected: the maker says not to use it for counters |
| Netlify Database | Rejected: 10 credits per compute unit, from the same 300 monthly credits that pause all our sites when they run out. A counter could take the site down |
| **Upstash Redis, free plan** | **Chosen**: adds 1 safely by itself, old counts expire by themselves, 500,000 commands a month |

What Upstash costs us: a new account, two secrets, and one more company on the privacy page (it gets hashes and
numbers only). Over the free limit it returns errors and ADR-004 takes over. A free database with no requests
for about 30 days is deleted, after two warning emails, so those emails must reach the founder.

We call its REST API with `fetch`. No new package.

## ADR-002: reserve first, give back on failure

`QuotaGuard.check` + `charge` become one `reserve`, which returns `allowed`, `remaining` and `release()`.

1. `reserve` adds 1 and sets the expiry in one transaction (`/multi-exec`), then reads the new number.
2. If the number is over the limit, it takes the 1 back and refuses.
3. If the AI fails, or no model is set up, the route calls `release()`.

The add is atomic, so requests at the same moment can't all see "1 left" (FR-003). *Rejected*: a Lua script. It
saves one call on refusals only. If a reserve times out after Upstash counted it, that one use can be lost.

## ADR-003: whose address counts

`clientIp` takes the edge secret as an argument and decides in this order:

1. `x-plainspoke-edge` equals `EDGE_SECRET` (constant-time compare): the request came through our Cloudflare, so use
   `cf-connecting-ip`.
2. `EDGE_SECRET` is set but the header is missing or wrong: use `x-nf-client-connection-ip`, the address Netlify sees.
3. `EDGE_SECRET` is not set: as today. This keeps the deploy safe before Cloudflare is configured.

IPv6 addresses are cut to their /64 network. `x-forwarded-for` is never used in cases 1 and 2.

A Cloudflare rule on our domain adds the secret header. *Rejected*: trusting Cloudflare's address ranges, because
Cloudflare says they are shared by all its customers; and turning its proxy off, because that changes the
domain's certificate and routing two days before the beta.

**Not proven yet**: that Cloudflare's free plan allows this rule, that Cloudflare replaces a `cf-connecting-ip`
sent by a visitor, and that Netlify does the same for its header. Steps 1, 5 and 3 below test them, in that order.

## ADR-004: if the store fails, count in memory

`FallbackQuotaStore` wraps Upstash and today's `MemoryQuotaStore`. On an error or after 1 second it uses memory and
logs one line with the reason, never the address, code or key. A reservation is released in the store that made it.
The risk is accepted: during an outage limits are as weak as today, but no customer is blocked.

## ADR-005: time limits still fit

Each request can now wait 1 s to reserve and 1 s to release. The worst cases today are 29.5 s of 30 (rewrite, brief)
and 18.5 s of 20 (roast), so the AI call limits drop for rewrites and briefs:

| Route | AI call limit now | New | New worst case |
|---|---|---|---|
| rewrite, brief | 14 s | 13 s | 29.5 s of 30 |
| roast | 8.5 s | 8.5 s | 20.5 s of 22 |
| studio | 25 s | 25 s | 27 s of 30 |

Changed 2026-12-08, approved by the founder: the roast limit was going to drop to 7.5 s, but 5 of 50 timed roast calls
took 7.5 to 8.5 s (T004). The route's own limit goes from 20 to 22 s instead.

A rewrite that takes 13 to 14 s would now fail. How often that happens is checked before the change. PR #23
(Groq backup) merged first with a 29 s budget, so this change lowers it to 27 s: 29 s of 30 at worst.

## Data

One number per key. No tables.

| Key | Expires |
|---|---|
| `{namespace}:{fix\|roast\|studio}:{hash of address + UTC day}` | 2 days after last use |
| `{namespace}:{fix\|studio}:{hash of code}` | 7 days after the code's last day; never, for codes with no date |

The hash is HMAC-SHA256 with `QUOTA_HASH_SECRET`. Changing that secret resets every count.

## Settings

| Variable | Live | Previews | Local |
|---|---|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | set | set | empty |
| `QUOTA_NAMESPACE` | `live` | `preview` | empty |
| `QUOTA_HASH_SECRET` | set | a different value | empty |
| `EDGE_SECRET` | set last | a test value | empty |

If any of the first four is empty, counts stay in memory as today, with one log line when only some are set.
Previews share the database under their own names, because the free plan has one (FR-008).

## API

No change to requests, responses, messages or status codes.

## Files

- New: `lib/quota/{upstashStore,fallbackStore,keys}.ts`, `app/api/_shared/quotaStore.ts` (builds the store from settings)
- Changed: `lib/studio/quota.ts`, `lib/http/clientIp.ts`, `lib/brief/service.ts`, `app/api/_shared/fixQuota.ts`,
  routes `fix/rewrite`, `brief`, `roast`, `studio/generate`
- Text: `app/legal/privacy/page.tsx`, `docs/gtm/08-beta-launch.md` (settings), `docs/mvp/01_POST_STUDIO_SPEC.md`
- Tests beside them, added to the `test` script in `package.json`

## Order

1. Founder: Upstash account and database, and a look at whether Cloudflare offers the rule.
2. Failing tests, then code: keys and addresses, reserve and release, Upstash store, fallback, routes.
3. Draft PR. On its preview: SC-001, SC-003 (real Upstash), SC-004, SC-006 and the Netlify half of SC-002.
   If Netlify's header can be faked, stop and change ADR-003 before merging.
4. With the founder's OK: live settings without `EDGE_SECRET`, then merge.
5. Founder adds the Cloudflare rule. Then set `EDGE_SECRET`, redeploy, and run SC-005 and the rest of SC-002.
   Previews don't run through Cloudflare, so its part can only be tested here. If it fails, empty `EDGE_SECRET`.

Until step 5 the free limit can still be skipped with a made-up address. Paid counts are right from step 4.

## Constitution check

- "Servers stay stateless" (Track A storage): the servers do, but a usage number now lives outside the browser.
  Posts, facts and voice stay in the browser. Approving this plan approves that exception.
- Zero paid tools: yes. Injected I/O and tests first: yes.

## Risks

- Cloudflare rule removed or secret mistyped: visitors could share Cloudflare's address and its 3 free fixes. Paid
  codes are not affected. SC-005 is repeated after any Cloudflare change.
- The Upstash token can change live counts. It is only in Netlify's settings, never in the repo or logs.
- PRs #21 and #23 edit the same rewrite route. Whichever merges later is rebased.

## Rollback

Empty `UPSTASH_REDIS_REST_URL` and redeploy: counts go back to memory. Empty `EDGE_SECRET` and redeploy: addresses
are read as today.
