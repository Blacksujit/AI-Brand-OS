# 02 — Slop Score (roast-first funnel) — spec

Status: approved direction 2026-12-05 (founder chose "roast-first" and "drafts queue, you approve").
Builds on `01_POST_STUDIO_SPEC.md`; the Studio stays as step 2.

## 1. Requirements

**Problem.** Two problems. "Write posts in my voice" is useful but nobody shares it, so it gets no reach. And the Studio output reads as restated input (session-4 test), which nobody pays for.

**Goal.** A free, one-input, playful verdict that people share. It funnels into the Studio and the packs.

Functional
- F1. Paste any post (yours or someone else's, 40–3,000 chars) and get a **Slop Score** from 0 to 100, plus:
  - a short roast headline (≤ 90 chars),
  - 3 roast lines, each quoting an exact phrase from the post,
  - a one-line "translation" of what the post actually says.
- F2. The deterministic score is always returned. If the LLM is unavailable or the visitor is over the LLM limit, the roast falls back to templated lines built from the detected signals. Roasting never hard-fails.
- F3. One-click share: X intent, LinkedIn share, copy link. The link opens `/r?c=…` with a rich preview card (OG image) showing the score and headline. It never contains the post text.
- F4. Share links are HMAC-signed. A tampered or unsigned link shows a neutral "Check your own post" card with no custom text, so nobody can put arbitrary text on our domain.
- F5. Funnel: "Now write mine without the slop" scrolls to the Studio. If the visitor ticks "this is my post", it is prefilled into "past posts".
- F6. "Try a cursed example": three made-up, clearly labelled slop posts.
- F7. Studio prompt v2 picks one angle per format and opens on a concrete detail. Verbatim restating is forbidden (fixes the session-4 quality issue).

Non-functional
- Roast p50 under 5 s (flash-lite measured at 1.4–5 s). Free LLM roasts: 10 per IP per day, then the deterministic fallback.
- No post text is stored. The share payload holds only score, verdict and headline.
- Tone: roast the writing, never the person. No comments on identity, looks or employer. The prompt enforces this, and the fallback lines are fixed data.

Out of scope: accounts, a leaderboard database, a persistent quota store (KV later if abused).

## 2. Architecture

```
Browser ── POST /api/roast ──► route (composition root)
                                 ├─ scoreGenericness (pure, existing)
                                 ├─ QuotaGuard (existing, own instance, 10/day)
                                 ├─ Roaster(LlmClient)  ── Gemini (existing client)
                                 │     └─ fallbackRoast(report)  (no LLM)
                                 └─ CardSigner(secret)  → signed share token
Browser ── GET /r?c=token ─────► page: verify → render card + CTA; metadata → og:image
Crawler ── GET /api/og?c=token ─► ImageResponse (verify; neutral card if invalid)
```

## 3. Low-level design

- `lib/prompts/roast.ts`: `ROAST_SYSTEM_PROMPT`, `buildRoastUserPrompt(post, report)`, `FALLBACK_LINES` (signal label → lines), `VERDICT_TITLES` (score band → title). Data and prompts only.
- `lib/roast/schema.ts`: zod `roastRequestSchema`, `roastLlmSchema`, plus `RoastResponse` and `RoastErrorResponse` types.
- `lib/roast/roaster.ts`: `Roaster` class (LlmClient injected) and `parseRoast(raw)`. Also `fallbackRoast(report)`, a pure function.
- `lib/roast/card.ts`: `CardSigner` class (secret injected), with `sign(payload)` and `verify(token)`. HMAC-SHA256 over a base64url JSON payload, using node `crypto` and a constant-time compare.
- `lib/roast/band.ts`: `scoreBand(score)` → `{ key, title, color }`, shared by the UI, OG image and page.
- `features/roast/`: `api.ts` (fetch wrapper), `examples.ts`, and the components `SlopRoaster`, `ScoreDial`, `RoastCard`, `ShareBar`.
- `features/funnel/Funnel.tsx`: client component that holds the prefill state shared by Roaster and Studio.

## 4. API

`POST /api/roast` with body `{ post: string }`
- 200: `{ score, verdict, signals, roast: { headline, lines[3], translation }, source: "ai" | "fallback", share: { token } }`
- 400: `{ error: "validation", message }`

`GET /api/og?c=<token>` → 1200×630 PNG. `GET /r?c=<token>` → share page.

## 5. Data

None persisted. Env vars:
- `ROAST_CARD_SECRET` (required to sign; without it, share links carry no headline)
- `ROAST_FREE_DAILY` (default 10)
- the existing `GEMINI_*`

## 6. Folders

`lib/roast/*`, `lib/prompts/roast.ts`, `app/api/roast/route.ts`, `app/api/og/route.tsx`, `app/r/page.tsx`, `features/roast/*`, `features/funnel/Funnel.tsx`.

## 7. Implementation plan

1. Prompts and pure libs (band, card, fallback, parse), with node:test tests.
2. API route and OG route.
3. UI: hero roaster, dial, card, share bar, examples, funnel wiring. Restyle hero and pricing ("Slop detox" naming, same prices).
4. Studio prompt v2.
5. Typecheck, tests, preview deploy, smoke tests (API, OG image, share page), founder runs the prod deploy.
6. Marketing agent: a daily cloud job writes X/LinkedIn drafts into Typefully as drafts. The founder approves; nothing is auto-published and no DMs are sent.
