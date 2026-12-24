# 050: Run Plainspoke on Fly.io

**Why**: Netlify refuses production deploys (account credits used up) and may pause the live site.
**Goal**: the same app on one Fly Machine, tested on its fly.dev address, then moved to plainspoke.sujit.top.

## Requirements
- FR-001 Netlify keeps working unchanged until the move, from the same code.
- FR-002 Visitor limits cannot be avoided by sending a made-up address header on either host.
- FR-003 Sign-in, sign-out and sync use the address in the visitor's browser, not the server's own address.
- FR-004 A build that is not told it is production uses the staging data and is not indexed.
- FR-005 Usage stays inside $5 a month: one shared-cpu-1x 512MB Machine, shared IPv4, no spare Machine or database.
- FR-006 No `.env` file reaches the image. The server does not run as root.

## Design
`lib/http/host.ts` is the only file that knows which host is running. It reads `FLY_APP_NAME`, which Fly sets on its Machines.

| Concern | Netlify | Fly |
|---|---|---|
| Direct visitor address | `x-nf-client-connection-ip` | `fly-client-ip` (Netlify's header is ignored: anyone could send it) |
| Through Cloudflare | `cf-connecting-ip`, only with our edge secret | the same |
| Public address | `request.nextUrl.origin` | `https://` + `Host` (Next's own server reports `0.0.0.0:3000`) |

A forged `Host` only affects the sender: a browser always sends the real one, so the cross-site check on sync holds.

The stage is set by the `CONTEXT` build argument in `fly.toml`: `production` since the move on 2026-12-25.
Public `NEXT_PUBLIC_*` values and `WAITLIST_ONLY` are fixed at build time, so `scripts/fly-deploy.sh` passes them from
`frontend/.env.fly.local` (not in git). Server secrets go in with `fly secrets`, never as build arguments.

## Moving the domain (done 2026-12-25)
To undo: point the proxied Cloudflare CNAME `plainspoke` back to `plainspoke.netlify.app` (now `ymk80k0.plainspoke.fly.dev`).
The live `QUOTA_HASH_SECRET` and `ROAST_CARD_SECRET` are new, so counts restarted and older share cards no longer show.

1. A full signed-in post, the share image and the visitor limits pass on fly.dev.
2. `CONTEXT = "production"`, `NEXT_PUBLIC_SITE_URL = https://plainspoke.sujit.top`, and the privacy page names Fly.io.
3. `fly certs add plainspoke.sujit.top`, then change the DNS record. Netlify stays as the way back.

## Copying the secrets
`node scripts/netlify-to-fly.mjs` shows what would be copied, by name only; `--apply` copies it. Netlify never gives back
a value marked secret, so on staging those come from `frontend/.env.local` or are made new, and names Fly already has are
left alone. Production is refused until `fly.toml` builds production, and its hidden values must be added by hand.

Both stages use the same Supabase project and Upstash database, so those keys carry over. `QUOTA_HASH_SECRET` and
`ROAST_CARD_SECRET` do not: the test copy has random ones, and the script says CHECK for them in production. With a new
`QUOTA_HASH_SECRET` every count restarts at 0; with a new `ROAST_CARD_SECRET` old share links stop showing their card.
`EDGE_SECRET` must equal the one Cloudflare sends, or all visitors through one Cloudflare server share one limit.
