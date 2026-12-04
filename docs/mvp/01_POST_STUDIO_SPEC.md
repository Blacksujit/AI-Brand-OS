# Post Studio: self-serve, free first (2026-12-05)

Supersedes the pricing and the "Voice Report Card" part of `00_MVP_SPEC.md`. The founder rejected $99 / Rs 4,999 as too expensive for the buyers he can reach this week. The new goal is a product a stranger can try in under a minute and pay for the same day.

## 1. Requirements

### Customer journey
1. A visitor lands on `/`. The hero says what they get and has one button: "Try it free, no signup".
2. They paste 2–5 posts they wrote before, plus what they shipped (a release note, PR description, changelog or plain notes). An optional "why" answer adds context.
3. Within about 15 seconds they get 3 posts (LinkedIn, X, short X) in their voice, each with a copy button.
4. They also see a **Generic-o-meter**: how AI-generic their own writing scores, and how the new posts score. It's the shareable hook.
5. After the free runs are used up, a paywall shows the packs. Payment goes through a hosted checkout link. The founder emails an access code, which unlocks more generations.

### Functional
- F1 Generate 3 posts from past posts plus "what I shipped". No account.
- F2 Deterministic generic-ness score (0–100, lower is better) with the phrases that triggered it. No LLM, so it costs nothing.
- F3 Free quota: 3 generations per IP per day (best effort), with a clear message when it runs out.
- F4 An access code (from a paid pack) raises the quota. Codes are configured server-side.
- F5 Pricing: Starter $5 / Rs 299 (20 generations), Pro $12 / Rs 799 (100 generations), Done-for-you $49 / Rs 2,999 (10 human-reviewed posts in 24h).

### Non-functional
- Under 20s p95 per generation. Inputs capped (posts ≤ 6,000 chars total, shipped ≤ 4,000) to bound cost and latency.
- The LLM key is server-only (`GEMINI_API_KEY`). The model can be set with `GEMINI_MODEL`.
- Prompts live in `lib/prompts/`, never inline.
- No user text is stored. Requests are processed and discarded.

### Out of scope (this week)
Accounts, a database, automated credit accounting, payment webhooks, scheduling or auto-posting.

## 2. Architecture

```
Browser (StudioForm) --POST /api/studio/generate--> Route handler (Vercel, Node runtime)
   -> validate (zod) -> QuotaGuard (in-memory per IP | access code)
   -> PostGenerator(LlmClient, promptBuilder) -> GeminiClient (REST, fetch)
   -> GenericnessAnalyzer (pure) scores input + output
   <- JSON { posts[], voice: { before, after } }
```
Everything stays on the existing Vercel project, so there's no second deploy. The Python backend is untouched.

Known limit: the in-memory quota resets on a cold start and differs per instance. That's acceptable for launch, because abuse is bounded by input caps and the Gemini key's own quota. The upgrade path is Upstash or Vercel KV behind the same `QuotaStore` interface.

## 3. Low-level design
| Module | Responsibility |
|---|---|
| `lib/voice/genericness.ts` | `scoreGenericness(text, lexicon): GenericnessReport`. Pure, and the lexicon is injected. |
| `lib/voice/lexicon.ts` | Cliché phrase list (data only). |
| `lib/llm/types.ts` | `LlmClient` interface: `complete({system, user, json}) → string`. |
| `lib/llm/gemini.ts` | `GeminiClient implements LlmClient` (REST generateContent, timeout). |
| `lib/prompts/studio.ts` | System and user prompt templates for post generation. |
| `lib/studio/schema.ts` | zod request/response schemas and limits. |
| `lib/studio/quota.ts` | `QuotaStore` interface, `MemoryQuotaStore`, `checkQuota(ip, code)`. |
| `lib/studio/generator.ts` | `PostGenerator` (DI: LlmClient). Builds the prompt, parses and validates the JSON output. |
| `app/api/studio/generate/route.ts` | Composition root: wires the above, maps errors to HTTP. |
| `features/studio/components/*` | `Studio` (form + state), `PostCard`, `GenericMeter`, `Paywall`. |

## 4. API
`POST /api/studio/generate`
- Request: `{ pastPosts: string, shipped: string, why?: string, accessCode?: string }`
- 200: `{ posts: [{ format: "linkedin"|"x"|"x_short", text }], voice: { before: Report, after: Report }, remaining: number }`
- 400 validation (field messages) · 429 `{ error: "quota", remaining: 0 }` · 502 upstream LLM failure · 503 no key configured.

## 5. Data
No database. Env vars: `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `STUDIO_ACCESS_CODES` (comma-separated `CODE:limit` pairs), and `NEXT_PUBLIC_CHECKOUT_{STARTER,PRO,DFY}_{USD,INR}`.

## 6. Folders
See the table in §3. Everything is under `frontend/lib/{voice,llm,prompts,studio}` and `frontend/features/studio`.

## 7. Implementation plan
1. Analyzer + lexicon + unit tests (`node --test`).
2. LLM client, prompt and generator. Quota. Route.
3. UI: Studio section on `/`, with the hero CTA scrolling to it and pricing updated.
4. Build on Vercel. Smoke-test the API with and without the key.
5. Founder: add `GEMINI_API_KEY` and checkout links. Issue codes manually after each payment.

## 8. Marketing (how it gets the first payments)
- The hook is the free Generic-o-meter: "I scored 62/100 generic. What's yours?" It's shareable and free to run.
- Daily: DM 30 builders who just shipped something. Run the Studio on their public release note yourself and send them the 3 posts: "made these from your release, free, want 20 more for Rs 299?"
- Price sits below every competitor (cheapest AI tier found: Hypefury $6/platform/mo). It's one-time, has no subscription, and takes UPI.
- Pass bar by 12-10: 5 paid. If it's under 2, the problem is reach, not price. Move to the job-seeker angle (same tool, "projects → LinkedIn posts").
