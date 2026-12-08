# 03 — "Fix it": the red pen that finds your story (MVP spec)

Date: 2026-12-05. Status: approved by the founder ("go ahead with the wedge"). Research and rationale: `docs/research/04_VALIDATION_AND_WEDGE.md`.

## 1. Requirements

**Problem.** LinkedIn shows generic posts to fewer people (posts without concrete detail reach 13–23% less than their author's average). AI tools produce more generic text. Only human ghostwriters pull out the specifics, by interviewing the author.

**User.** A founder, consultant or engineer who posts on LinkedIn, has a draft (theirs or AI-written), and knows it reads generic.

**Job.** Turn a generic draft into a specific post in under 2 minutes, then publish it without copy-paste.

**Flow (one primary action per state):**
1. **Paste** → Slop Score with red-pen marks (exists).
2. **Fix it** → 2–3 questions, each anchored to a quoted weak phrase. The user answers in one line each. Answers may be skipped.
3. **Rewrite** → the post rewritten with only the user's facts. Shows the before → after score.
4. **Post** → one click to LinkedIn (Day 2), or Copy as the fallback.

**Functional requirements:**
- F1. Questions: 2–3, each with `quote` (an exact phrase from the post) and `ask` (≤ 140 chars). Deterministic fallback when the model is unavailable.
- F2. Rewrite: keeps the author's language and stance; uses only facts in the original post or the answers; removes stock phrases; ≤ 3,000 chars.
- F3. **No invented facts.** Every number in the rewrite must appear in the post or an answer. Violations trigger one retry with feedback; if still present, the response lists them and the UI marks them in red ("check this").
- F3b. **No invented reasons.** The rewrite never adds a motive, backstory, feeling or "why" the author didn't give (prompt rule; not machine-checkable). **Shape:** the main post has at least 2 paragraphs separated by blank lines; a draft with fewer counts as a violation and shares F3's single retry. (Was 3 until 2026-12-07: with only two facts, the third paragraph was filled with a saying.) **No sayings:** general lines that would fit under anyone's post are left out, also when the author wrote them; real claims, backed opinions, thanks, specific advice and calls to action stay (prompt rule; not machine-checkable).
- F4. The rewrite is re-scored with the same deterministic scorer, so before/after is honest.
- F5. Quota: 3 free fixes per IP per day; access codes from paid packs raise it (reuses `QuotaGuard`). Roasts stay free.
- F5b. **An ended code means Free, not blocked** (the FAQ promises "you're back on Free"). When the server refuses the *saved* code as expired or unknown, the browser sends the rewrite once more without it, so it draws on the free allowance, and says so next to the result. An expired code is then forgotten; an unknown one stays saved, because it may be our configuration that is wrong. A code the visitor has just *typed* is never swapped for a free fix: they see why it was refused.
- F5c. **A used-up code still gets the free fixes** (founder's decision, 2026-12-07: paying must never leave someone with less than Free). A *saved* code with no fixes left is refused with reason `used_up`, and the browser retries once without it, as in F5b, so the rewrite is a free one (no X or Threads versions). Unlike F5b the code stays saved and active: the Pro period hasn't ended, so the fact and voice limits in the browser stay Pro. The Monday brief is Pro only and is still refused.
- F6. LinkedIn: sign in with LinkedIn (OpenID Connect + `w_member_social`), post text to the member's own profile, return the post URL. No posting without an explicit click. No scheduling in the MVP.
- F7. Homepage shows only the flow. Pricing and FAQ move to `/pricing`. The old Studio moves to `/studio` (existing DM links keep working), off the homepage.

**Non-functional:** nothing persisted server-side (no post text, no answers). The LinkedIn token lives only in an encrypted httpOnly cookie. Responses < 15 s. Mobile 390 px works with no overflow. Reduced motion respected.

**Out of scope (MVP):** X posting (paid per post), scheduling, analytics (needs Community Management API approval), story-bank memory, images.

## 2. Architecture

```
Browser (features/redpen)                     Next.js route handlers (app/api)           Pure core (lib/fix, node:test)
RedPenFlow state machine  ── POST /api/roast ─▶ existing                                 
   input→scored→asking→    ── POST /api/fix/questions ─▶ FixCoach.questions ──▶ parseQuestions, fallbackQuestions
   rewritten→posted        ── POST /api/fix/rewrite   ─▶ FixCoach.rewrite   ──▶ parseRewrite, unsupportedNumbers
                           ── GET  /api/linkedin/start|callback ─▶ LinkedInOAuth ─▶ sealSession/openSession (AES-GCM)
                           ── POST /api/linkedin/post ─▶ LinkedInPublisher ──▶ escapeLittleText
```
- LLM access goes through the existing `LlmClient` interface (DI). Prompts live in `lib/prompts/fix.ts`.
- Quota reuses `QuotaGuard` + `MemoryQuotaStore` (known limit: per-instance memory; KV later).
- Composition roots are the route handlers; services take dependencies in their constructors.

## 3. Low-level design

`lib/fix/core.ts` (pure, no value imports via `@/`):
- `parseQuestions(raw, post): FixQuestion[]`: extracts JSON, keeps items whose `quote` occurs in the post (case-insensitive), clips, max 3. Throws `FixParseError` if none survive.
- `fallbackQuestions(report, copy): FixQuestion[]`: one question per strongest signal, from injected templates; always ≥ 2 (generic templates fill the gap).
- `parseRewrite(raw): string`: extracts `{"post": "..."}`, trims, clips to 3,000.
- `unsupportedNumbers(rewrite, sources): string[]`: numbers (digits incl. `%`, `x`, `k`, decimals, `,` separators) present in the rewrite but in none of the sources. Normalises `1,000` = `1000`. List numbers (`1.`, `2)` at line start) are ignored.
- `paragraphCount(text): number`: blocks separated by one or more blank lines, ignoring empty ones.

`lib/fix/coach.ts`: `FixCoach(llm)` with `questions(post, report)` and `rewrite(post, answers)`; `rewrite` retries once with the problems (`{numbers, paragraphs}`) in the prompt. Only `unsupported` numbers are returned to the UI; a draft that is still short after the retry is returned as is.

**Busy model (2026-12-07).** When the first call gets 429 or 503, the same single retry waits first: 5 s after a 429, which is refused at once, and 1.5 s after a 503, so two 13 s calls, and 1 s each to reserve and give back a fix, still fit in the route's 30 s. If the call that ends the rewrite is also 429 or 503, the 503 `unavailable` message says we're busy and to try again in a minute. Other failures retry at once, as before. No fix is charged. The Monday brief shares this. When the 429 is for Gemini's daily limit, nothing is retried: roast and questions show the standard text at once, and the rewrite and the brief say to try again tomorrow.

**Backup model for rewrites (2026-12-08).** When Gemini refuses a rewrite call with 429 or 503, daily limit included, the same call goes to `qwen/qwen3.8-27b` on Groq at once (`BackupLlm` in `lib/llm/backup.ts`). Only `/api/fix/rewrite` uses it, and only when `GROQ_API_KEY` is set. Other failures, timeouts included, stay with Gemini.
- *Why Groq:* with our prompt `gemini-3.5-flash` took 18 to 32 s, and a busy flash-lite up to 9 s to refuse; Qwen took 0.3 to 2.5 s. `gpt-oss-120b` changed an author's meaning or kept sayings. Qwen invented one line in 8 posts, so it stays a backup. Groq's output goes through the same checks (F3, shape, names).
- *Time:* one budget of 27 s per request covers every call and wait, which leaves 2 s to reserve and give back a fix. A Gemini call gets at most 13 s, a Groq call 6 s, and each no more than what is left. With under 1 s left, Groq isn't asked.
- *After Groq has answered,* the rewrite's second call goes straight to it.
- *If Groq fails too,* Gemini's error counts and the retry above runs as if there were no backup. Exception: when Gemini's day is used up and Groq is only busy, Groq's error counts, so the visitor is told to try in a minute, not tomorrow.
- *Risk:* Groq lists this model as a preview that may be discontinued at short notice. The server log names each use and each failure of the backup, never the text.
- *Privacy:* the text goes to a second company, so the privacy policy, the FAQ, the note under the box, the voice panel and the README name Groq in the same change.

`lib/linkedin/` (Day 2):
- `session.ts`: `sealSession(data, secret)` / `openSession(token, secret)` (AES-256-GCM, key = SHA-256(secret), expiry checked). Pure, node:crypto.
- `littleText.ts`: `escapeLittleText(text)` escapes `\ | { } @ [ ] ( ) < > # * _ ~` as LinkedIn's Posts API requires.
- `client.ts`: `LinkedInOAuth` (authorize URL, code exchange, userinfo) and `LinkedInPublisher` (`POST /rest/posts`), `fetch` injected.

## 4. APIs

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/fix/questions` | `{post}` | `200 {questions:[{id,quote,ask}], source:"ai"\|"fallback"}` · `400 validation` |
| POST | `/api/fix/rewrite` | `{post, answers:[{id,quote,ask,answer}], accessCode?}` | `200 {post, before, after, unsupported:string[]}` · `400` · `402 {error:"quota", remaining:0}` · `402 {error:"code", reason:"expired"\|"used_up"}` · `400 {error:"code", reason:"unknown"}` · `503 {error:"unavailable"}` |
| GET | `/api/linkedin/start` | — | `302` to LinkedIn; sets `li_state` cookie |
| GET | `/api/linkedin/callback` | `code,state` | `302 /?linkedin=connected\|error`; sets `li_session` cookie |
| GET | `/api/linkedin/me` | — | `{connected:boolean, name?:string, configured:boolean}` |
| POST | `/api/linkedin/post` | `{text}` | `200 {url}` · `401 {error:"not_connected"}` · `502 {error:"linkedin", status}` |
| POST | `/api/linkedin/logout` | — | `204`; clears the cookie |

The quota is charged only on a successful rewrite. Questions are free (cheap and needed to show value).

## 5. Database

None. Stateless by design (privacy promise: nothing saved). Session state is the encrypted cookie. Revisit when the story bank lands (Supabase table `stories`, documented then).

## 6. Folder structure (new or moved)

```
DESIGN.md                                   design rules (Stitch DESIGN.md format)
frontend/lib/fix/{core,coach,schema}.ts, fix.test.ts
frontend/lib/prompts/fix.ts
frontend/lib/linkedin/{session,littleText,client,fromEnv}.ts, linkedin.test.ts   (Day 2)
frontend/app/api/fix/{questions,rewrite}/route.ts
frontend/app/api/linkedin/{start,callback,me,post,logout}/route.ts               (Day 2)
frontend/features/redpen/{api.ts,copy.ts}, components/{RedPenFlow,FixQuestions,RewriteResult,PostActions}.tsx
frontend/app/pricing/page.tsx, frontend/app/studio/page.tsx
```
`features/roast` keeps the score/markup components; `SlopRoaster` becomes `RedPenFlow`; `features/funnel` is removed.

## 7. Implementation plan

Day 1: DESIGN.md → `lib/fix` tests then code → prompts → fix routes → RedPenFlow UI → `/pricing`, `/studio` → tsc + tests + Playwright → commit.
Day 2: `lib/linkedin` tests then code → routes → Post button → founder creates the LinkedIn app (§8) → preview test → prod.

## 8. Founder setup for LinkedIn (Day 2)

1. https://www.linkedin.com/developers/apps → Create app. It must be linked to a LinkedIn **Company Page** (create one for BrandOS if needed) and verified by a Page admin.
2. Products tab: add **Sign In with LinkedIn using OpenID Connect** and **Share on LinkedIn** (both self-serve).
3. Auth tab: redirect URLs `https://brandos-three-gray.vercel.app/api/linkedin/callback` and the preview URL.
4. Vercel env (prod + preview): `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_SESSION_SECRET` (random 32 bytes). Until set, the Post button falls back to Copy + open LinkedIn.
