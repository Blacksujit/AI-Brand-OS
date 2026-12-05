# 05 — Plainspoke v2 spec (APPROVED 2026-12-05)

Status: approved by the founder via plan review on 2026-12-05. Supersedes the journey in 03 and extends 04 (pricing and UPI decisions in 04 still stand).
Planning: Sonnet Explore + Plan agents, reviewed by Opus. Design rules: aiuxplayground.com ui-design skills (Design Taste Frontend, Hallmark, Minimalist UI; Unslopovich for review).


## Context
The founder tested the live app and would not pay for it. Four reasons, all confirmed:
- the output is about as good as ChatGPT;
- it is a one-off with no reason to come back;
- it looks generic and has no vibe;
- there are too many steps.

Decisions made this session:
- **Buyer:** consultants and freelancers who live off their LinkedIn reputation and post weekly.
- **Business:** an open-source core drives virality, and a paid hosted Pro tier earns the money.
- **Surface:** web app first, browser extension later.

Constraints:
- First sale between 2026-12-07 and 12-10.
- No paid tools until there is revenue.
- UPI payments only.
- Honest by design: never invent facts.

Design rules come from aiuxplayground.com ui-design skills:
- **Design Taste Frontend + Hallmark + Minimalist UI** for building.
- **Unslopovich** for review passes.

This planning round was run with Sonnet: one Explore agent mapped the code and one Plan agent drafted the plan. I reviewed the draft and trimmed it below.

## 1. Problem → why → easiest path (customer view)
- **Problem.** Each weekly post costs a consultant 40 to 90 minutes. They either skip the week or let ChatGPT write it, and the result sounds like every other consultant. Prospects can spot that, and a generic post does more damage than silence.
- **Why ChatGPT is not enough.** It does not remember the consultant's facts, so it invents them. It does not remind them every week. And they have to write a good prompt every time.
- **Job to be done.** "On Monday, turn the client story in my head into one post that sounds like me and contains only what happened, in under 5 minutes."
- **Easiest-path principle.**
  - Nothing to configure.
  - Everything is inferred from the user's own posts and answers.
  - Every step has one tap and produces a visible result.

## 2. Why someone pays ₹999 a month (three differentiators)
1. **Fact vault with provenance (the moat).**
   - Every interview answer becomes a `Fact` the user owns.
   - Rewrites may use only facts from the vault and the pasted post.
   - Each sentence carries a source chip, for example "from your answer, 3 Dec".
   - A sentence whose source cannot be traced is marked in red. This extends the existing `unsupportedNumbers` check in `lib/fix/core.ts`.
   - The vault grows every week, so leaving it behind is a real cost.
2. **Monday brief (the habit).**
   - Three questions about the user's week produce one post in their voice, plus cutdowns for X and Threads.
   - The questions target gaps in the vault.
3. **Voice profile (the hook).**
   - The user pastes 5 to 10 of their own posts.
   - A fingerprint is computed in the browser, with no model call.
   - Up to 3 of those posts are sent as examples with each rewrite.
   - If the output scores more generic than the user's own baseline, it is retried once.

On top of that, the result screen shows proof: the Slop Score before and after, side by side, computed by `scoreGenericness`.

## 3. User journey (first "wow" in under 60 seconds)
1. **Home.** One sheet with an H1 of no more than 7 words and an autofocused textarea. Nothing else.
2. **Live red pen while typing.** Marks are computed in the browser by `lib/voice`, with no request. This is the wow, at about 5 seconds.
3. **Margin questions.** About 800 ms after the paste, `/api/fix/questions` fetches 2 or 3 questions. Each one sits in the margin next to the phrase it is about, and is answered inline. There is no separate step.
4. **Rewrite.** One button. It shows source chips and the before and after scores.
5. **Voice offer, once, after the wow.** "Paste 5 of your posts to make it sound like you." The user can skip it.
6. **Save moment.** "Keep these answers for next week?" One tap saves them to the vault.
7. **Paywall.** It opens only when the user taps something locked:
   - X or Threads cutdowns;
   - the Monday brief;
   - an 11th fact;
   - a voice profile with more than 3 posts.

   The sheet shows the price, a UPI QR code and a field for the Pro code.
8. **Return.** If a vault exists, the home page opens on "Your week", which leads into the Monday brief.

## 4. Feature split
- **Open source, MIT: `plainspoke-lint`.** Built from `lib/voice` (`genericness.ts`, `lexicon.ts`), which remains the only copy of that code.
  - CLI: `npx plainspoke-lint post.md`.
  - A GitHub Action.
  - An SVG Slop Score badge.

  Every badge and share card links back to the site. That is what spreads it.
- **Free web.**
  - Live red pen.
  - Roast and share card (`/r`).
  - 3 LinkedIn rewrites a day.
  - Up to 10 facts in the vault.
  - A voice profile from up to 3 posts.
- **Pro.**
  - Unlimited vault.
  - Voice profile from up to 10 posts.
  - Monday brief.
  - X and Threads cutdowns.
  - Post log with a check for stories the user has already used.
  - From Track B: email reminders and sync across devices.

## 5. Architecture
- **Pure, tested modules.**
  - `lib/voice/fingerprint.ts`
  - `lib/vault/{facts,provenance}.ts`
  - `lib/brief/questions.ts`
  - `lib/flow/reducer.ts`
- **Services with an injected `LlmClient`.**
  - `FixCoach` (`lib/fix/coach.ts`) gains `{ voice, facts }`.
  - A new `BriefCoach`.
- **Prompts.**
  - They live in `lib/prompts/{fix,brief,voice}.ts`.
  - Each file exports a `PROMPT_VERSION`, and that version is echoed in every response.
- **Storage ports.**
  - `VaultStore` and `ProfileStore`: `LocalVaultStore` (localStorage) in Track A, a Supabase adapter in Track B.
  - Servers stay stateless: the client sends its profile and facts in each request.
  - Each request is capped at 12 facts and 3 example posts, which keeps token use bounded.
  - Without a Pro code, the server cuts the request down to free-tier limits.
- **Quota.**
  - Track A: keep `MemoryQuotaStore` behind `QuotaStore` (`lib/studio/quota.ts`).
  - Track B: `SupabaseQuotaStore`.
- **Entitlements.**
  - Track A: access codes, parsed by `parseAccessCodes`.
  - Track B: an `entitlements` table.

## 6. Low-level design
```ts
interface VoiceProfile { version: 1; createdAt: string; exemplars: string[];
  stats: { avgSentenceWords: number; sentenceCv: number; shortLineRatio: number;
    openers: string[]; signatureWords: string[]; avoidWords: string[]; usesEmDash: boolean } }
type FactKind = "win" | "number" | "lesson" | "client" | "story";
interface Fact { id: string; kind: FactKind; text: string;
  source: { postHash?: string; questionId?: string; answeredAt: string };
  usedIn: { postId: string; at: string }[] }
interface RewriteResponse { post: string; versions: ChannelVersion[]; unsupported: string[];
  sentences: { text: string; factIds: string[] | "post" | "unsourced" }[];
  scores: { before: number; after: number }; promptVersion: string }
```
- **Flow reducer.** It replaces the roughly 12 `useState` calls in `RedPenFlow.tsx`.
  - States: `idle → marked → questions_ready → answering → rewriting → done`.
  - `paywall` and `error` sit on top of a state and remember the one before.
- **Provenance.** The model tags each sentence `[f:id]`. The tags are stripped before display. An unknown id means the sentence is marked unsourced.

### 6.1 Voice fingerprint: detailed design (added 2026-12-05, session 21)
- **Limits (`VOICE_LIMITS`).**
  - Saving a profile needs at least 2 posts. Free users can save up to 3; with an access code saved in the browser, up to 10.
  - Each post must be 40 to 3,000 characters, the same bounds as the roast.
  - At most 3 exemplars go into a rewrite request: the least generic ones by `scoreGenericness`.
- **Stats.** All are computed in the browser, with no model call.

  | Stat | How it is computed |
  |---|---|
  | `avgSentenceWords` | mean words per sentence across all posts |
  | `sentenceCv` | spread of sentence lengths: coefficient of variation, the same split as the "Same-length sentences" signal |
  | `shortLineRatio` | share of non-empty lines with 8 words or fewer |
  | `openers` | first 3 words of each post, unique, up to 5 |
  | `signatureWords` | words of 4+ letters, not stopwords or clichés, that appear in 2 or more posts; ranked by how many posts use them, up to 12 |
  | `avoidWords` | the author's own cliché hits, so the model doesn't copy slop from their examples |
  | `usesEmDash` | whether any post contains an em dash |
- **Purity.** `fingerprint.ts` gets a `VoiceMetrics` object: sentence lengths, variation, clichés, generic score and stopwords. It imports no values, so `node --test` runs it directly. `lib/voice/metrics.ts` builds the default object from `genericness.ts` and `lexicon.ts`.
- **Prompt.** `lib/prompts/voice.ts` (`VOICE_PROMPT_VERSION`) renders a style section and the exemplars.
  - The exemplars are for voice only: the model must never take facts, numbers, names or stories from them.
  - `unsupportedNumbers` still checks only the post and the answers.
- **Baseline retry.** The server computes the baseline: the mean `scoreGenericness` of the exemplars it received, so the client can't fake it.
  - A retry happens when the main post scores more than `VOICE_BASELINE_SLACK` (10, one signal) above the baseline.
  - That retry shares the single existing retry, so a rewrite is still at most two model calls.
- **API.** `POST /api/fix/rewrite` accepts an optional `voice: { exemplars (1 to 3), stats }`; every array and string is bounded by zod.
  - The response adds `voiced: boolean`, `baseline: number | null` and `promptVersion`.
- **Storage.** `LocalJsonStore<T>(storage, key, parse)` in `lib/storage/local.ts`. It is generic, so the vault reuses it.
  - Bad or old JSON fails `parseVoiceProfile` and loads as no profile.
- **UI.** The `VoiceSheet` appears under the rewrite: "Make it sound like you".
  - Saving shows "Rewrite again in my voice".
  - Once saved, every rewrite sends the voice, and the sheet shows a summary with Edit and Remove.

## 7. APIs and database
- **Track A.**
  - `POST /api/fix/rewrite` gains `voice`, `facts` and the new response fields.
  - New: `POST /api/brief/questions` (Pro).
- **Track B.**
  - Routes: `GET/PUT /api/vault`, `GET/PUT /api/profile`, `GET /api/me`, `POST /api/posts`.
  - Sign-in: Supabase magic link.
  - Tables:
    - `profiles(user_id, voice jsonb)`
    - `facts(id, user_id, kind, text, source jsonb, archived)`
    - `post_log(id, user_id, body_hash, fact_ids, posted_at, url)`
    - `entitlements(user_id, plan, period_end)`
    - `usage(key, day, count)`
  - Row-level security means each user sees only their own rows. Only the service role can write to `entitlements` and `usage`.
  - Posts are stored as hashes only, unless the user opts in.
- **Streaming rewrite** moves to Track B: it is an unverified risk on Netlify functions.

## 8. Design system v2 (keeps the red-pen identity)
- **Color tokens.** OKLCH, defined only in `:root`:

  | Token | Value |
  |---|---|
  | paper | `oklch(.972 .012 85)` |
  | sheet | `oklch(.99 .008 85)` |
  | ink | `oklch(.24 .02 260)` |
  | pencil | `oklch(.5 .02 260)` |
  | hairline | `oklch(.88 .012 85)` |
  | pen (the only accent) | `oklch(.56 .2 28)` |
  | highlight | `oklch(.93 .13 100)` |

  No pure black or white.
- **Type.**
  - Display: Sofia Sans Extra Condensed 800, roman.
  - Body: Sofia Sans.
  - Nanum Pen: margin notes only, 24px or larger.
  - Scale: 14, 16, 18, 24, 36, 56, 88. Lines no wider than 60ch.
- **Motion.**
  - Easing: `cubic-bezier(0.16,1,0.3,1)`.
  - Animate transform and opacity only.
  - With reduced motion, a crossfade of 150 ms or less.
- **States.** Every control has all 8 interaction states, plus loading, empty and error states.
- **Remove.**
  - The blue ruled lines and the hard offset shadow: use hairlines instead.
  - Pricing cards with gray borders and icon squares: use plain ruled rows instead.
  - Eyebrow labels, section numbers and em-dashes in UI copy.
- **Pages.**
  - Home: the sheet only.
  - Voice onboarding: a sheet on the same page.
  - Pricing: one ruled list.
  - `/pay/*`: restyled, with the logic unchanged.
  - Result: before and after scores, plus source chips.
- **Review.** An Unslopovich-style review at 1440 px and 390 px before each push.
- **Delete, in a separate commit after grep shows nothing imports it.**
  - Legacy routes: `app/(app)`, `(auth)` and `(onboarding)`.
  - The `features/*` that only those routes use.
  - Legacy tailwind tokens.

## 9. Folders
- New under `frontend/lib/`:
  - `voice/fingerprint.ts`
  - `vault/{facts,provenance,store}.ts`
  - `brief/{questions,coach}.ts`
  - `flow/{reducer,types}.ts`
  - `prompts/{brief,voice}.ts`
  - `storage/local.ts`
- New under `frontend/features/`: `{vault,brief,voice}/components/`.
- New under `frontend/app/api/`: `brief/`.
- Track B: `packages/plainspoke-lint/`.

## 10. Implementation plan (docs first, as CLAUDE.md requires; tests first for pure modules)
**Track A: by 2026-12-10. This is what the sale depends on.**

| Date | Step | Done when |
|---|---|---|
| 12-05 | Write `docs/mvp/05_V2_SPEC.md` (requirements, API, schema) and update `DESIGN.md` with the v2 tokens | committed |
| 12-06 | Write the flow reducer and its tests, then refactor `RedPenFlow` onto it | tests pass, behaviour unchanged |
| 12-06 | Live red pen while typing, margin-anchored questions | marks appear with no network request |
| 12-07 | Local fact vault, save moment, JSON export and import | survives a reload, feeds the rewrite |
| 12-07 | Voice fingerprint and example posts in the `FixCoach` prompt | fingerprint tests pass |
| 12-08 | Provenance chips, before and after scores | unknown ids render as "unsourced" |
| 12-08 | Monday brief (Pro) | 3 questions lead to 1 post |
| 12-09 | Design v2 tokens and restyle of home, result, pricing, `/pay` | screenshots at 1440 and 390, no overflow, Unslopovich pass |
| 12-09 | Paywall sheet on locked taps only | it never opens on arrival |
| 12-10 | `tsc`, `npm test`, Netlify deploy smoke test, mobile UPI check | all green |

If time runs short, cut in this order:
1. The Monday brief.
2. Provenance chips.
3. Restyling of the secondary pages.

The minimum set that can be sold is the vault, the voice profile, the live red pen and the new home and result design.

**Track B: after 12-10.**
1. `plainspoke-lint`: package, CLI, Action and badge.
2. Supabase: schema, row-level security, magic link, and import of localStorage data on first login.
3. Supabase quota and entitlements, then retire access codes.
4. Email reminders, the post log and the repeat-story check.
5. Delete legacy code.
6. Browser extension.

## Verification
- **Pure modules:** `npm test` (node --test) covers the reducer, fingerprint, facts, provenance and brief questions. Run `tsc` with `NODE_OPTIONS=--max-old-space-size=3072`.
- **Live site:** Playwright on the Netlify deploy, since no local build is possible.
  - Paste a post: marks appear with no network call.
  - Answer the margin questions and rewrite: source chips and both scores appear.
  - Reload: the vault is still there.
  - As a free user, tap X or Threads: the paywall opens.
  - Enter the QA Pro code: the content unlocks and the Monday brief works.
  - Screenshots at 1440 and 390: no overflow and no console errors.
- **Voice quality:** run 5 real posts from the founder through the fingerprint and rewrite. The rewrite must not score above the original baseline and must contain no unsourced sentences.

## Open questions for the founder (defaults are assumed unless you say otherwise)
1. Can you share 5 real LinkedIn posts, yours or a consultant friend's with their permission, to test the voice against? Without them, "sounds like you" is not verified.
2. Track A stores the vault in the browser. Default: add a JSON export and import button so a paying user cannot lose it.
3. `plainspoke-lint` license. Default: MIT, which means competitors can reuse the lexicon.
4. The first buyers get their Pro code by email after you check their UPI payment. Default: keep that until Track B.
