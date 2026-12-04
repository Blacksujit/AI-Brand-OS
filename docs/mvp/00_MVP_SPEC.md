# BrandOS Launch MVP — Spec (2026-12-04)

Scope: the smallest thing that collects money by 2026-12-10. It supersedes the full PRD for the next 14 days.
The PRD (`docs/01_PRD.md`) stays the long-term vision. Evidence: `docs/research/01–03`.

## 1. Requirements

### Offers (decided by the founder, 2026-12-04)
| Offer | Buyer | Price | Fulfilment |
|---|---|---|---|
| **Release Content Pack** | Technical founders of dev-facing products | $99 / Rs 4,999 one-time | Semi-manual: the founder runs the existing pipeline and reviews output; 10 posts in 24h |
| **Voice Pack** | Engineers and indie hackers (from the free tool) | $9 / Rs 799 one-time, 30 posts | Phase 3 (self-serve). Until then: same semi-manual flow |
| **Voice Report Card** | Anyone (free, viral loop) | Free | Self-serve, no signup |

### Functional
- F1: Public offer page: problem, offer, pricing, how it works, FAQ, contact. Must satisfy payment-provider KYC review.
- F2: Legal pages: Terms, Privacy, Refund, Contact. KYC requires these at a live URL.
- F3: "Buy" CTAs open hosted checkout links (Dodo; Razorpay for INR/UPI). Links come from config, never hardcoded. If a link is unset, show "Request a free sample" instead.
- F4: Voice Report Card: the user pastes 3–10 of their own posts and gets scores (human-ness vs. AI-generic phrasing, sentence rhythm, specificity, hook strength) plus 3 concrete fixes. Results are shareable as a 1200×630 OG image with `?ref=` attribution. Only text the user pastes; no scraping.
- F5: Post-purchase intake: repo/changelog URL, 5 past posts, 3 "why" answers, delivery email.
- F6: The founder's fulfilment path: a CLI/admin action that runs the existing content engine against an intake and exports 10 posts for review.

### Non-functional
- Report card responds in < 5 s. The deterministic analyzers run without an LLM. An LLM is optional, only for the "3 fixes" text.
- Abuse limits: input capped at 10 posts / 15k chars; IP rate limit.
- No PII beyond email and the text the user pastes. Report inputs are not stored unless the user opts to share.
- Cost ceiling: report card ≤ $0.002 per run (Gemini Flash only for fixes).

### Out of scope (14 days)
Accounts/login for buyers, subscriptions, trends, knowledge base UI, LinkedIn/X OAuth posting, scheduling.

## 2. Architecture

```
[Vercel] Next.js frontend (existing app, new public routes)
   /            offer page (replaces current landing)
   /voice       Voice Report Card (client) ──POST──▶ [Render] FastAPI backend
   /r/[id]      shared report + OG image                 /api/v1/public/voice-report
   /legal/*     terms, privacy, refund, contact          /api/v1/public/intake
   /thanks      post-checkout → intake form               (existing style analyzers, DI)
   Checkout ──▶ Dodo / Razorpay hosted links (config)    Postgres (Render) via existing SQLAlchemy/Alembic
```
- Phase 1 is frontend-only (static). Phases 2–3 add the backend.
- Reuse, don't port: `services/style/analyzers.py` (Lexical/Syntactic/Tonal/Structural) is the scoring core. We add an `AiGenericnessAnalyzer` beside it (cliché-phrase lexicon + uniformity signals). The lexicon lives in `backend/prompts/`-style data files, not in code.
- Public endpoints get their own router (`api/v1/public.py`), unauthenticated and rate-limited via existing slowapi.

## 3. Low-level design (Phase 2)
- `services/voice_report/service.py` — `VoiceReportService(analyzer: StyleAnalyzer, generic: AiGenericnessAnalyzer, fixes: FixSuggester, repo: VoiceReportRepository)`; `create(posts: list[str], share: bool, ref: str | None) -> VoiceReport`.
- `services/voice_report/generic.py` — `AiGenericnessAnalyzer.extract(text) -> dict[str, float]`; lexicon loaded from `backend/data/ai_cliches.txt`.
- `services/voice_report/fixes.py` — `FixSuggester` protocol; `LlmFixSuggester` (prompt `prompts/voice_report_fixes.md`) and `HeuristicFixSuggester` fallback.
- `repositories/voice_report.py` — persists only shared reports (id, scores JSON, created_at, ref).
- `services/intake/service.py` + `repositories/intake.py` — store pack intake; notify the founder (email via config'd webhook).

## 4. APIs (Phase 2)
| Method | Path | Body → Response |
|---|---|---|
| POST | `/api/v1/public/voice-report` | `{posts: str[1..10], share: bool, ref?: str}` → `{id?, scores: {human: 0-100, rhythm, specificity, hooks}, flags: [{phrase, count}], fixes: str[3]}` |
| GET | `/api/v1/public/voice-report/{id}` | → same scores (shared only) |
| POST | `/api/v1/public/intake` | `{order_ref, email, repo_url?, changelog?, past_posts: str[], why: str[3]}` → `{received: true}` |
| POST | `/api/v1/public/webhooks/dodo` | provider webhook → 204 (signature-verified; Phase 3) |

## 5. Database (Phase 2, Alembic migration)
- `voice_reports(id uuid pk, scores jsonb, flags jsonb, ref text null, created_at timestamptz)`
- `pack_intakes(id uuid pk, order_ref text, email text, payload jsonb, status text check in ('new','in_progress','delivered'), created_at)`
- `orders(id uuid pk, provider text, provider_ref text unique, email text, product text, amount_minor int, currency text, created_at)` (Phase 3, webhook-fed)

## 6. Folder structure (additions only)
```
frontend/app/(public)/page.tsx, voice/, r/[id]/, legal/{terms,privacy,refund,contact}/, thanks/
frontend/features/offer/      offer-page sections + pricing config reader
frontend/lib/config/offer.ts  reads NEXT_PUBLIC_CHECKOUT_* env vars
backend/api/v1/public.py
backend/services/voice_report/, backend/services/intake/
backend/repositories/voice_report.py, intake.py
backend/data/ai_cliches.txt
backend/prompts/voice_report_fixes.md
```

## 7. Implementation plan
| Phase | Date | Deliverable | Gate |
|---|---|---|---|
| 1 | 12-05 | Offer page + legal pages + config'd checkout CTAs, deployed to Vercel | Live URL → founder submits Dodo + Razorpay KYC |
| 2 | 12-06→08 | Voice Report Card (backend endpoint + `/voice` + share image), intake form, backend on Render | Tests for analyzers/service/API; manual run on 5 real samples |
| 3 | 12-09→10 | Checkout links live; Dodo webhook → `orders`; `/thanks` → intake | First real payment received |
| 4 | 12-10→18 | GTM per `docs/gtm/`; fulfil packs; iterate | 3/30 pilot pass bar |

## Open decisions (need the founder)
- Domain (KYC credibility; `*.vercel.app` may be accepted but is weaker).
- Support email + legal name shown in Terms/Refund.
- Deploy approval for Vercel (frontend) and Render (backend).
- Name: "BrandOS" may collide with existing companies; do a quick trademark/domain check before buying a domain.
