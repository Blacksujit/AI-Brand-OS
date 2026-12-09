# 04 — Premium: subscriptions, multi-channel, voice memory (spec)

Date: 2026-12-05. Status: **APPROVED by the founder 2026-12-05** (see §8). It builds on `03_FIX_IT_SPEC.md` (the Red Pen flow, which is live).

Founder decisions (2026-12-05): subscription tiers replace the pay-once packs. The first buyer is a founder or consultant (one person, one brand, posts weekly). Other channels go through a unified posting API, and LinkedIn stays native (spec 03 §8). The product has to feel premium and launch-ready.

## 0. Research findings (verified 2026-12-05 from secondary sources; confirm on vendor pages before paying)

| Item | Finding | Consequence |
|---|---|---|
| Ayrshare | No free plan. Premium **$149/mo for 1 profile**, Launch $299/mo for 10 profiles, Business $599/mo for 30. Since 2026-03-31, X needs your own X developer app. | **Rejected.** On a $15 plan each user is a profile, so Ayrshare loses money at any scale. |
| Outstand | Pay-as-you-go **$19/mo including 3,000 posts**, about $0.007→$0.005 per post above that, **unlimited connected accounts**. X needs customer-owned credentials. No free trial. There is no pricing page (the numbers are on the homepage), the post quota counts failed attempts, and there are no third-party reviews. | **Deferred** (decision 5): was the primary candidate. Revisit after the first payments. |
| Zernio (formerly Late) | Per connected account: first 2 free, then $6 each for accounts 3–10, $3 for 11–100, $1 above 100. White-label is marketed. X is passed through at X's rate, metered from 2026-10-01. | **Fallback.** At ~3 accounts per user it costs about $9–18 per user per month early on, too much at $15. Viable after 100 accounts. |
| Upload-Post | $24/mo ($16 yearly) for 5 profiles, $50/mo for 25. API on every plan. | Profile-capped, so it doesn't fit per-user connections. |
| X API | Pay per use: **$0.015 per post, $0.20 per post containing a URL** (since 2026-04-20). No monthly minimum. | Fine for text posts. Links on X cost about 13 times as much, so Pro gets a monthly cap on X link posts (F11). |
| Instagram | Needs a Business or Creator account. Publishing to accounts we don't own needs **Advanced Access, which requires App Review plus Business Verification**. A post needs media. | Through the unified API, the vendor's approved app covers this. Instagram needs an image, so it comes in Phase D (text-only before that). |
| Threads | Publishing limits not verified (search returned nothing). | Verify during Phase C. |
| Billing | **Dodo Payments**: merchant of record (handles overseas VAT and GST), 4% + 40¢ plus 0.5% for subscriptions, adaptive currency (INR and USD). **Razorpay**: cheaper for INR, +0.99% for Subscriptions, and RBI's e-mandate OTP rules can cause failed renewals. | **Dodo for all subscriptions** (one webhook, one source of truth, tax handled). Razorpay stays for one-off INR payments only if needed. |

Sources: social-api.ai, postwire.io, post2all.com, upload-post.com, zernio.com/pricing.md, postpeer.dev, outstand.so homepage, invisibleapi.ai, developers.facebook.com (Instagram Platform), dodopayments.com, serviceexportguide.com. Several are vendor blogs. Treat the prices as directional.

## 1. Requirements

**User.** A founder or consultant who posts 1–3 times a week, mostly on LinkedIn, sometimes on X or Threads. They will pay for writing that sounds like them, without fluff, in a format each channel accepts, published without copy-paste.

**Tiers** (prices to confirm; shown in INR to Indian visitors, otherwise USD):

| | Free | Pro ₹499 a month (₹4,990 a year), beta price | Agency (waitlist) |
|---|---|---|---|
| Slop Score roasts | unlimited | unlimited | — |
| Fixes (questions + rewrite) | 3 per day | 200 per month (fair use) | — |
| Channel versions per fix | LinkedIn only | LinkedIn, X, Threads (and Bluesky and Facebook once connected) | — |
| Voice memory | — | yes | — |
| One-click post | LinkedIn compose prefill | Native posting to connected channels | — |
| Scheduling | — | yes, with retry and alerts | — |
| Client workspaces, approvals | — | — | "Join the waitlist" (₹3,999 / $49) |

**Functional requirements:**
- F1. **Multi-format rewrite.** One fix returns versions per channel: LinkedIn (≤ 3,000 chars), X (≤ 280 weighted chars, where every URL counts as 23 and a thread of up to 5 is allowed), Threads (≤ 500). The same no-invented-facts check (spec 03 F3) runs on every version. Each version has its own Copy and Open/Post button.
- F2. **The paywall appears right after the "wow".** The Free user sees the full LinkedIn rewrite. The X and Threads versions show blurred, with "Unlock with Pro". The 402 at quota is the second trigger. The nav shows "Pricing" as a quiet link, never as a primary button.
- F3. **/pricing** shows Free and Pro side by side (monthly or yearly toggle), with Agency as a waitlist form. The packs are removed. The FAQ is rewritten for subscriptions: cancel anytime, no refunds (decision 6), GST invoices, what "fair use" means.
- F4. **Accounts.** Sign in by email magic link (Supabase Auth). No passwords. Anonymous use (roast plus 3 fixes a day) keeps working without sign-in.
- F5. **Entitlement from billing.** The Dodo webhook (signature verified, idempotent by event id) sets `subscriptions.status`. Access is checked server-side on every paid call. Lapses: `past_due` keeps Pro for 3 days of grace, then falls back to Free. Cancel keeps Pro until `current_period_end`.
- F6. **Voice memory.** Pro users save up to 5 example posts and a short "about me" (role, offer, audience, banned words). The rewrite prompt includes them. It is stored for the user, **never used for training**, and deletable from Settings in one click (row delete, not a soft delete).
- F7. **Channel connections.** LinkedIn through our own OAuth (spec 03 §3–4). Other channels through `PostingProvider` (the vendor's connect flow, opened in a popup). Connection status is shown per channel. On an expired or revoked token, the UI shows "Reconnect" and scheduled posts for that channel pause (never silently dropped).
- F8. **Posting.** Only on an explicit click or a schedule the user created. Each post carries an idempotency key (`post_id + channel`), so a retry never publishes twice. The returned URL is stored and shown.
- F9. **Scheduling.** The user picks a date and time in their own time zone (stored as UTC plus an IANA zone). A cron job runs every 5 minutes. On failure: retry at +5 min and +30 min, then mark it failed and email the user with a "post now" link.
- F10. **Validation before publish.** Per-channel limits are checked with the same counter as F1. Mentions are left as plain text (no tag resolution in v1, and the UI says so). Instagram is not offered until images exist (Phase D).
- F11. **Abuse and cost limits.** Pro: 200 fixes a month, 60 published posts a month, 10 X posts containing a link per month. Free stays IP-limited, plus an account limit once signed in. All limits come from config, not code.
- F12. **Invoices.** Dodo issues the invoice (it is the merchant of record, so GST and VAT are on the invoice). Settings links to Dodo's customer portal for invoices, card changes and cancellation.

**Non-functional:** server-side entitlement only (the client is never trusted). Secrets only in env. Provider tokens are encrypted at rest (AES-GCM, key from env), or held by the vendor and referenced by id. Responses: rewrite < 20 s for three channels. 390 px mobile works with no overflow.

**Privacy change.** The "nothing saved" copy becomes "Saved for you, never used for training, delete anytime". `/legal/privacy` lists Supabase (storage), the posting vendor, Dodo, and the LLM provider. The copy must ship in the same release as accounts.

**Out of scope (v1):** Agency workspaces and approvals, analytics, images and Instagram (until Phase D), comment replies, team seats, automatic mention resolution.

## 2. Architecture

```
Browser                         Next.js route handlers (composition roots)          Core (pure, node:test)              Adapters
features/redpen  ─ POST /api/fix/rewrite ─▶ FixCoach.rewriteAll ───────────────▶ lib/fix (+ channel formats)        LlmClient
features/account ─ /auth/callback ─────────▶ Supabase Auth                                                            Supabase
features/channels─ GET/POST /api/channels ─▶ ChannelService ──────────────────▶ lib/channels/limits (counter)       LinkedInPublisher | ThreadsPublisher | BlueskyPublisher
features/schedule─ POST /api/posts ────────▶ PostService ─▶ PostRepository                                           SupabasePostRepository
                 ─ GET  /api/cron/publish ─▶ PublishWorker (claim due jobs, retry policy) ─▶ lib/posts/retry           (external cron: Supabase pg_cron+pg_net or GitHub Actions; CRON_SECRET)
Dodo             ─ POST /api/billing/webhook ─▶ BillingService ─▶ EntitlementRepository ◀── EntitlementGuard (used by every paid route)
```

- **Dependency injection:** every service takes interfaces in its constructor (`PostingProvider`, `PostRepository`, `EntitlementRepository`, `Clock`, `Mailer`). Route handlers are the only places that build concrete adapters.
- **Publishers:** each network is one adapter behind a shared `Publisher` interface (LinkedIn, Threads Graph API, Bluesky AT Protocol). A paid unified vendor (Outstand, Zernio) would later be one more adapter, with no change to callers.
- **Quota:** `QuotaGuard` gets a `SupabaseQuotaStore` (fixes counted per user per month, or per IP per day for anonymous use). This fixes the per-instance memory reset from spec 01.
- **Prompts:** channel instructions live in `lib/prompts/channels.ts`. The voice-memory block is built in `lib/prompts/voice.ts`. No prompt text in services.

## 3. Low-level design

- `lib/channels/limits.ts`: `type Channel = "linkedin" | "x" | "threads" | "bluesky" | "facebook"`, `CHANNEL_LIMITS`, `weightedLength(text, channel)` (X: URLs count as 23 and CJK characters count as 2; others count code points), `validateForChannel(text, channel): Violation[]`. Pure.
- `lib/fix/coach.ts`: `rewriteAll(input, channels, voice?)` makes one model call that returns JSON `{ versions: Record<Channel, string[]> }` (an array allows X threads). It runs `unsupportedNumbers` and `validateForChannel` per version, with one retry carrying feedback (the max of 2 model calls stays).
- `lib/billing/entitlement.ts`: `resolvePlan(subscription | null, now): "free" | "pro"` (grace and period-end rules from F5). Pure, table-tested.
- `lib/billing/dodoWebhook.ts`: verifies the signature (standard-webhooks), maps events to `SubscriptionChange`. The mapping is pure, and verification takes the secret as a parameter.
- `lib/posts/retry.ts`: `nextAttempt(attempts, error): Date | "failed" | "paused"` (`token_expired` → paused; transient → +5 min, +30 min; then failed).
- `lib/posting/provider.ts`: `interface PostingProvider { connectUrl(userId, channel); listConnections(userId); publish(req: { connectionId, text: string[], idempotencyKey }): Promise<PublishResult> }`. `lib/posting/outstand.ts` implements it.
- `lib/posts/worker.ts`: `PublishWorker.runOnce(now)` claims due rows with `update … set status='publishing' where status='scheduled' and run_at<=now returning *` (an atomic claim, so overlapping cron runs never double-post), then publishes and records the result.

## 4. APIs (all JSON; auth = Supabase session cookie unless noted)

| Method & path | Auth | Request → Response | Errors |
|---|---|---|---|
| POST `/api/fix/rewrite` | optional | `{post, answers, channels?}` → `{versions, before, after, unsupported, locked: Channel[]}` | 402 quota, 400 bad input, 503 model |
| GET `/api/me` | yes | → `{email, plan, periodEnd, usage:{fixes, posts}, limits}` | 401 |
| PUT `/api/voice` | Pro | `{about, examples: string[≤5]}` → `{ok}` | 401, 403 not Pro, 400 |
| DELETE `/api/voice` | yes | → `{ok}` (hard delete) | 401 |
| GET `/api/channels` | yes | → `[{channel, status: connected\|expired\|none, handle}]` | 401 |
| POST `/api/channels/:channel/connect` | Pro | → `{url}` (vendor or LinkedIn OAuth) | 403 |
| POST `/api/posts` | Pro | `{channel, text[], runAt?: ISO, timeZone}` → `{id, status, url?}` (no runAt means publish now) | 403, 409 duplicate, 422 limit violation |
| DELETE `/api/posts/:id` | yes | cancels if still scheduled → `{ok}` | 404, 409 already published |
| GET `/api/cron/publish` | `Authorization: Bearer CRON_SECRET` | → `{claimed, published, failed}` | 401 |
| POST `/api/billing/webhook` | Dodo signature | Dodo event → 200 (idempotent) | 400 bad signature |
| POST `/api/billing/checkout` | yes | `{plan: pro, interval: month\|year}` → `{url}` (Dodo hosted checkout with `metadata.user_id`) | 401 |
| POST `/api/waitlist` | none | `{email, tier:"agency"}` → `{ok}` | 400, 429 |

## 5. Database (Supabase Postgres; RLS on, users see only their own rows; service role used only by the webhook and cron)

```sql
profiles        (user_id uuid pk → auth.users, time_zone text not null default 'Asia/Kolkata', created_at)
subscriptions   (user_id uuid pk, dodo_customer_id text, dodo_subscription_id text unique, plan text check (plan in ('pro')),
                 interval text, status text check (status in ('active','past_due','cancelled','expired')),
                 current_period_end timestamptz, updated_at)
billing_events  (event_id text pk, type text, received_at timestamptz)          -- webhook idempotency
voice_profiles  (user_id uuid pk, about text check (length(about) <= 1000), examples text[] check (cardinality(examples) <= 5), updated_at)
channel_connections (id uuid pk, user_id uuid, channel text, provider text check (provider in ('linkedin','outstand')),
                 external_ref text, handle text, status text check (status in ('connected','expired')),
                 token_ciphertext bytea null, expires_at timestamptz null, unique (user_id, channel))
posts           (id uuid pk, user_id uuid, channel text, body text[] not null, status text check (status in
                 ('scheduled','publishing','published','failed','paused','cancelled')), run_at timestamptz,
                 time_zone text, attempts int default 0, last_error text, external_url text,
                 idempotency_key text unique, created_at)                    -- index (status, run_at)
usage_counters  (key text pk, count int not null, period text)               -- 'user:<id>:fix:2026-12', 'ip:<ip>:fix:2026-12-05'
waitlist        (email citext pk, tier text, created_at)
```

## 6. Folder structure (new)

```
frontend/lib/channels/limits.ts (+ limits.test.ts)
frontend/lib/billing/{entitlement,dodoWebhook}.ts (+ tests)
frontend/lib/posting/{provider,outstand}.ts
frontend/lib/posts/{retry,worker,repository}.ts (+ tests)
frontend/lib/supabase/{quotaStore,repositories}.ts
frontend/lib/prompts/{channels,voice}.ts
frontend/app/api/{me,voice,channels,posts,cron/publish,billing/{webhook,checkout},waitlist}/route.ts
frontend/app/{settings,auth/callback}/…
frontend/features/{account,channels,schedule}/…
supabase/migrations/0001_premium.sql
```

## 7. Implementation plan (phases, each shippable on its own)

**Phase A: sell Pro now (target 2026-12-07, no accounts yet).**
1. `lib/channels/limits.ts` with tests, then `rewriteAll` plus the channel prompts. RewriteResult gets LinkedIn, X and Threads tabs, each with Copy and Open. Free users see X and Threads locked (F1, F2).
2. `/pricing`: Free vs Pro, Agency waitlist (stored through `/api/waitlist`, or a mailto until the DB exists). Dodo **subscription** checkout links in env (`NEXT_PUBLIC_CHECKOUT_PRO_{MONTH,YEAR}`). Remove the packs and rewrite the FAQ.
3. Interim entitlement: the founder emails a Pro code after each Dodo sale. `STUDIO_ACCESS_CODES` gains an expiry (`CODE:limit:2027-01-07`) so a code stops working when the period ends unless renewed. This is documented as temporary and removed in Phase B.
4. Gates: tsc, tests, Playwright 1440 and 390, preview smoke, founder deploys prod.

**Phase B: accounts and automatic billing (target 2026-12-10).** Supabase migration, magic-link auth, `/api/billing/{checkout,webhook}`, `EntitlementGuard`, `SupabaseQuotaStore`, the Settings page (plan, Dodo portal link, delete data), the privacy page rewrite, voice memory (F6). Phase A codes are migrated to accounts by email, and then access codes are removed.

**Phase C: native posting and scheduling.** LinkedIn native (spec 03 Day 2), then direct free APIs: the Threads Graph API and Bluesky (AT Protocol), posts, the cron worker, retry, and failure email. X stays copy + open-intent (the X API charges per post). The founder creates the LinkedIn app and the Meta (Threads) app. Cron runs outside Vercel Hobby, whose cron fires only once a day.

**Phase D: later.** Images and Instagram, Agency workspaces and approvals, analytics.

## 8. Founder decisions (2026-12-05)
1. ~~Prices locked: Pro ₹999 / $15 a month, ₹9,990 / $150 a year.~~ (Superseded by decisions 7 and 8.)
2. ~~Posting vendor: Outstand~~ (replaced by decision 5).
3. The Phase A stopgap (manual Pro codes with an expiry) is approved until Phase B.
4. ~~Dodo subscription products don't exist yet; the founder creates Pro Monthly and Pro Yearly (INR and USD) and supplies the checkout links.~~ (Superseded by decision 7.)
5. **No paid tools until the first payment** (end of session 13). Drop Outstand for v1; Phase C uses direct free APIs (LinkedIn, Threads, Bluesky); X stays copy + intent link. Scheduling runs on Supabase pg_cron + pg_net or a GitHub Actions cron. Dodo is fine (per-sale fee, no monthly fee). **Open:** Vercel Hobby's terms forbid commercial use, so before taking payments decide on Vercel Pro, Cloudflare Pages/Workers (free) or Render (free).
6. **No refunds** (2026-12-05, session 17). The site promises no refunds and no delivery times. `/legal/refund` becomes a Cancellation Policy (non-refundable payments, cancel anytime and keep Pro to the period end, statutory consumer rights unaffected). The page stays because Dodo verification requires a refund and cancellation policy linked from the footer.
7. **UPI only; Dodo dropped** (end of session 17). Buyers pay the founder's UPI ID directly (0% fee) by QR or `upi://` link. No card payments, no foreign payments, no auto-renew. The founder checks each payment by hand and emails a Pro code (`CODE:200:<period end>`). Prices are INR only: Pro ₹999 a month, ₹9,990 a year; Done for you ₹2,999; Agency waitlist ₹3,999. Polar.sh and Razorpay were offered and declined. This **supersedes** decision 4, the USD prices in §1 and decision 1, the "GST invoices" part of F3, F5's Dodo webhook, F12, and Phase A step 2's Dodo links. Hosting (decision 5, open item) is settled: Netlify free, which allows commercial use. Phase B billing is re-specified when automatic payments come back; until then, the Phase A codes are the entitlement.
8. **Beta price** (2026-12-07): Pro ₹499 a month, ₹4,990 a year (12 months for the price of 10). Replaces the Pro prices in decision 7; Done for you and Agency stay the same.
9. **No `upi://` link on the page** (2026-12-09). The founder's ₹499 test from the pay button, to the personal UPI ID, was declined "for security reasons". Users of other sites report the same for links that open a UPI app. Replaces the link in decision 7; the QR code stays. A link may come back only with a merchant UPI ID and a payment that arrived through it.

## 9. UPI checkout (Phase A, decision 7)

### 9.1 Requirements
- U1. Each buy button (Pro monthly, Pro yearly, Done for you) opens `/pay/<item>`. The page shows the item, the INR amount and what happens next.
- U2. A QR code encoding `upi://pay?pa=<UPI_ID>&pn=Plainspoke&am=<amount>.00&cu=INR&tn=Plainspoke <item>`, which any UPI app can scan. No link or button opens that URI (decision 9). The UPI ID is printed as text with a Copy button, and the page says which amount to enter. Below 768 px this comes first and the QR code second, because a phone can't scan its own screen. If copying fails, the page says so and the ID can be selected by hand. A "Save QR code" link downloads the same QR as a PNG, so a buyer on one phone can scan it from their UPI app's gallery picker (2026-12-09; the founder found PhonePe Business's merchant ID asks for more turnover than we have, so the personal ID stays). The page says that the UPI app shows the account holder's name, not Plainspoke.
- U3. Proof of payment: a "Paid? Email us your UTR" mailto with the subject and a body template prefilled (item, amount, UTR, the email to send the code to). No promised delivery time (decision 6).
- U4. The copy is honest about the model: Pro doesn't renew by itself. To continue, you pay again. There's nothing to cancel. Payments are non-refundable (decision 6).
- U5. If `NEXT_PUBLIC_UPI_ID` is not set, `/pay/<item>` falls back to "Buy by email" (the existing pattern). It never renders a QR without a payee.
- U6. Every USD price, every Dodo mention and every auto-renew claim is removed from the pricing page, the FAQ, Terms, Privacy and the Cancellation Policy.
- Non-functional: the pages are static (the QR is rendered on the server at build time, so the page loads no client JS for it). 390 px with no overflow. The QR is at least 200 px with a quiet zone, so it scans from a laptop screen.
- Known risk: banks and UPI apps can also decline a QR or typed payment to a personal UPI ID. The founder test-pays by typed ID and by live QR scan before announcing. The lasting fix is a merchant UPI ID in `NEXT_PUBLIC_UPI_ID`, which needs a new build and no code change.

### 9.2 Architecture
Static route `app/pay/[item]/page.tsx` (`generateStaticParams` over the payable items; an unknown item returns 404). It reads the item from `features/offer/content.ts` and the payee from `siteConfig.upiId`. It builds the URI with `lib/payments/upi.ts` (pure, tested) and renders the QR as SVG with the `qrcode` package (MIT, no paid tool). One small client island: the Copy button. Buy buttons link to `/pay/<item>` through `PayButton`, which replaces `CheckoutButton`. `CheckoutKey` and `NEXT_PUBLIC_CHECKOUT_*` are deleted.

### 9.3 Low-level design
- `lib/payments/upi.ts`: `isValidUpiId(id: string): boolean` (`^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$`). `buildUpiUri(p: { payeeId; payeeName; amountInr; note }): string` throws on an invalid ID or an amount that is not a positive integer. Always 2 decimals, `cu=INR`, and every value URI-encoded with `encodeURIComponent`.
- `features/offer/content.ts`: `PayableItemId = "pro-month" | "pro-year" | "done-for-you"`, `payableItems: Record<PayableItemId, { name; amountInr; period: string | null; note }>`, plus `isPayableItemId()`. Plan prices reference these ids. The `usd` fields are removed.
- `features/offer/components/PayButton.tsx`: `<Link href="/pay/<id>">`, styled like the old button.
- `features/offer/components/UpiPayment.tsx` (server): the QR SVG, amount, payee, steps and the UTR mailto. `features/offer/components/CopyUpiId.tsx` (client).

### 9.4 APIs / database
None. No server route and no stored data: payments are matched by hand from the founder's bank app.

### 9.5 Folder changes
New: `app/pay/[item]/page.tsx`, `lib/payments/upi.ts` + `upi.test.ts`, `features/offer/components/{PayButton,UpiPayment,CopyUpiId}.tsx`. Removed: `features/offer/components/CheckoutButton.tsx`.

### 9.6 Plan
1. `upi.ts` with tests (added to `npm test`). 2. Content and config changes, `PayButton`, `/pay/[item]`. 3. Copy pass (U6). 4. Gates: tsc, tests, push → Netlify build, then check `/pay/*` at 1440 and 390 and scan the QR with a phone (founder).
