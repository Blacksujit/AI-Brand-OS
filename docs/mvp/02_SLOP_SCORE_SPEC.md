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

## 8. Visual design v2: "red pen" (built 2026-12-05)

**Why.** The first build (`c5c0275`) is a near-black page with one orange accent, a mono uppercase eyebrow and arrows on the buttons. That is the stock generated-page look. The product is an editor marking up a post, so the page should look like that.

**Subject, audience, job.** People who post on LinkedIn or X, mostly developers and founders. The page has one job: get them to paste a post, show them exactly which phrases gave it away, and get them to share the result.

**Palette** (fixed colours, independent of the site's light/dark theme):
| Name | Hex | Use |
|---|---|---|
| Copier paper | `#F4F6F8` | section background (cool, deliberately not cream) |
| Sheet | `#FFFFFF` | the post "page", with ruled lines in rule blue |
| Ballpoint ink | `#1D2433` | all typed text, buttons |
| Pencil | `#6B7385` | secondary text, counters |
| Correction red | `#D62F22` | red-pen marks only: strikes, score circle, margin notes |
| Highlighter | `#FFE45C` | behind flagged slop phrases |
| Rule blue | `#B9CBE4` | notebook rule lines on the sheet |

**Type.**
- Sofia Sans Extra Condensed 800: the headline, very large and tight. It is the same family as the site's Sofia Sans, so the page stays on brand.
- Sofia Sans: body and UI.
- Nanum Pen Script (≥ 24px): **only** for red-pen marks (score, verdict, roast headline, margin notes). Never for UI or body text, so the handwriting reads as the editor's voice and not as decoration.
- Both fonts were confirmed in next/font's Google list.

**Layout.** Left-aligned, one column; the result has two columns on desktop and stacks on mobile.
```
BrandOS                                   Roast a post  Write posts  Pricing
~~Thrilled to announce~~          <- struck in red on load (the one motion moment)
Paste a post. We'll mark                  "nobody is thrilled" (red margin note)
the AI slop in red.
sub copy (≤ 60ch)
+-- white ruled sheet: textarea (line-height = rule spacing) --------------+
Try a made-up one: [launch post] [humble brag] [coffee lesson]      [Roast it]

RESULT
"assembled, not written."  <- roast headline, red handwriting, above the sheet
+-- sheet: the post re-rendered ----------+   (78) hand-drawn red circle
| slop phrases highlighted + red strike   |   Certified slop
+-----------------------------------------+   margin notes = 3 roast lines
What it actually says: <translation, typed, large>
[Post on X] [Share on LinkedIn] [Copy link]
Write mine block: plain ink border, checkbox, "Write my posts" (no arrow)
```

**Principles.**
- Spend the boldness on red-pen markup over the visitor's own post. Everything else is quiet ink on paper.
- Only one motion moment: strike lines and the score circle draw in when a result appears (and once on the hero). Reduced motion turns them off.
- No uppercase eyebrows, no mono labels, no "→" on buttons, no soft card shadows. The sheet gets a 1px edge and a hard 2px offset.

**Build list.**
1. `lib/roast/markup.ts` (pure, with node:test tests): `markupSegments(text, phrases)` → `{ text, marked }[]`.
   - Case-insensitive.
   - Word boundaries only where the phrase starts or ends with a word character, so `#AI` and `—` still match.
   - Overlapping ranges are merged.
   - Phrases are the signal `hits` that occur in the text, plus `—`. Counts like `3×` never match.
2. `features/roast/fonts.ts`: next/font instances.
3. `MarkedPost.tsx`.
4. `PenScore.tsx`: replaces `ScoreDial.tsx`; delete the old file.
5. Rewrite `RoastCard.tsx` and `SlopRoaster.tsx`, and update the copy in `copy.ts`.
6. `.theme-paper` CSS-variable scope in `globals.css` for the header over the paper section. Remove the `dark` wrapper in `OfferPage`.
7. Playwright screenshots on desktop and at 390px, in both light and dark site theme (the default theme is dark, so the page below the hero stays dark: a sheet on a desk).
