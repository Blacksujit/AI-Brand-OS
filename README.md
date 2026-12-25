<p align="center">
  <a href="https://plainspoke.sujit.top">
    <img src="./docs/images/plainspoke-banner.png" alt="Plainspoke: say it plain. Posts that sound like you, not like AI." width="100%" />
  </a>
</p>

<p align="center">
  <b>A red pen for LinkedIn and X posts.</b><br />
  Paste a post. Plainspoke marks the AI slop in red, asks what really happened,<br />
  and rewrites it with only your facts. No invented numbers. No fake stories.
</p>

<p align="center">
  <a href="https://plainspoke.sujit.top"><img src="https://img.shields.io/badge/try_it-plainspoke.sujit.top-d62f22" alt="Try it live" /></a>
  <a href="https://github.com/Blacksujit/plainspoke/actions/workflows/ci.yml"><img src="https://github.com/Blacksujit/plainspoke/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-1D2433" alt="MIT license" /></a>
  <a href="./CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-1D2433" alt="PRs welcome" /></a>
</p>

<p align="center">
  <a href="https://plainspoke.sujit.top">Try it</a> ·
  <a href="#run-it-locally-in-a-minute">Run it locally</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#what-we-promise-and-what-we-dont">What we promise</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="./CONTRIBUTING.md">Contributing</a>
</p>

---

<p align="center">
  <img src="./docs/images/roast-verdict.png" alt="A launch post with every cliché struck through in red, a Slop Score of 78 circled, and a one-line translation: We launched a software thing with AI features. Stay tuned." width="90%" />
</p>

<p align="center"><sub>A real roast from the live site. Every struck phrase is a word-for-word quote from the post.</sub></p>

## Why this exists

AI writing tools made posting easy and reading painful. Feeds are full of "thrilled to announce", "game-changing" and "let that sink in". People scroll past them, and the authors lose the trust they were posting to build.

Asking ChatGPT to "make it sound human" doesn't help. It swaps one template for another, and to make the post vivid it often **invents things**: a 40% improvement that never happened, a customer who never said that, a lesson from a coffee that was never drunk.

Plainspoke goes the other way. It doesn't make up a better story for you. It finds the parts of your post that say nothing, asks you what actually happened, and writes the post from your answers.

## What it does

| | |
|---|---|
| **Specifics check** | A 0–100 generic score (lower is better) for how template-like a post reads. A model reads the post and quotes the exact spans it objects to; a quote that isn't in your post is dropped. When the model is down, you get the rule score from cliché density, sentence rhythm and other text signals, labelled *"Quick check only"*, never passed off as a reading. |
| **Red pen** | Every cliché in the post is struck through, from the model's quotes and the cliché list together. A short roast says what each one costs you, and a single line gives the post's actual content: *"We launched a software thing with AI features."* |
| **Fix it** | Two or three questions, each tied to a vague phrase in your post (*"what did the team actually build?"*). The rewrite uses only your answers. |
| **Source per sentence** | Every rewritten sentence shows the answer or saved fact it came from. A sentence with no source is marked *"check this"*. |
| **Invented-number and name check** | A number or name in the rewrite that you never gave sends the draft back for another try. If it survives, it's flagged in red, never quietly kept. |
| **Fact vault** | Your answers are kept as facts **in your browser** and reused in later posts, so you never answer the same question twice. You can export and import them as a file. |
| **Junk filter** | Gibberish, code, abuse or a lone emoji is turned away before anything is scored or sent to a model. |
| **One post, three channels** | The rewrite is fitted to LinkedIn, X and Threads, each counted the way that network counts characters (X weights links and wide characters). |
| **Share card** | Share your score on X or LinkedIn with a signed image card. |

The hosted app is in a private beta: [join the waitlist](https://plainspoke.sujit.top) and we send invite codes by hand. Our server doesn't store your posts. They are sent to Google's Gemini API, and Google may keep them and use them to improve its products. If Gemini is busy, questions and rewrites go to Groq instead. Leave out anything confidential. [Pro](https://plainspoke.sujit.top/pricing) raises the daily fix limit for people who post every week.

## How it works

```mermaid
flowchart LR
    P[Your post] --> G{Junk filter}
    G -- not a post --> X[Polite refusal, no model call]
    G -- post --> S[Specifics check<br/>model reading + rule check]
    S --> R[Red pen + roast]
    R --> Q[2–3 questions<br/>anchored to your words]
    Q --> A[Your answers]
    V[(Fact vault<br/>in your browser)] --> W
    A --> V
    A --> W[Rewrite from your facts only]
    W --> C{Invented number<br/>and name check}
    C --> O[LinkedIn · X · Threads]
```

Plainspoke is designed so that a model's mistake can't reach your post silently:

- **The model's reading must quote your post.** `lib/judge/` keeps only spans found word for word in your text, and the shown score stays inside the band of the model's verdict, so the number can't contradict it. The rule score (`lib/roast/score.ts`) is a pure function: same input, same score.
- **Questions must quote your post.** A model question whose quote isn't in your text is dropped. If the model fails, deterministic questions built from the score's signals are used instead.
- **Rewrites are checked, not trusted.** A draft with numbers or names that aren't in your post, answers or saved facts is sent back once. Any that remain are flagged in red.
- **The app keeps working without a model, and says so.** With no API key, or when the model is down, the score is the rule score, labelled *"Quick check only"* (with a retry button when the model was busy), and questions come from the score's signals. A failed model call doesn't use up your daily turn.

## What we promise, and what we don't

Plainspoke is honest by design, and that includes being honest about its limits.

- ✅ We promise: every struck phrase is a quote from your post, every question is anchored to your text, numbers and names you never gave are flagged, each sentence shows its source, and your facts are saved only in your browser (a rewrite sends the ones it uses to the model).
- ❌ We don't promise: the same score every time. A model reads the post, so a second reading can land a few points away; only the rule score in "Quick check only" mode is exactly repeatable.
- ❌ We don't promise: that every invented *claim* is caught. The check catches numbers and names. A made-up claim in plain words, with no number or name in it, gets marked *"check this"* only when it has no source.
- ❌ We don't promise that any post will go viral.

## Run it locally in a minute

You need Node 22. No API key is needed to start.

```bash
git clone https://github.com/Blacksujit/plainspoke.git plainspoke
cd plainspoke/frontend
npm install
npm run dev
```

Open http://localhost:3000 and paste a post. Without a key, roasts and questions use the deterministic fallback.

To turn on the model-written roasts and rewrites, create `frontend/.env.local`:

```bash
GEMINI_API_KEY=your-key        # free key from Google AI Studio
```

### Configuration

| Variable | Needed for | Default |
|---|---|---|
| `GEMINI_API_KEY` | Model-written roasts, questions and rewrites | unset (deterministic fallback) |
| `GEMINI_MODEL` | Picking a different Gemini model | `gemini-3.5-flash-lite` |
| `GROQ_API_KEY` | A backup model for questions and rewrites when Gemini is busy, over its limit or (for questions) too slow | unset (no backup) |
| `JUDGE_ENABLED` | Set to `false` to score with the rules only | on when a Gemini key is set |
| `ROAST_CARD_SECRET` | Signing share-card URLs | unset |
| `FIX_FREE_TOTAL` | Free rewrites per signed-in Google account, ever | 3 |
| `ROAST_FREE_DAILY` | Free roasts per visitor per day | see `app/api/roast` |
| `MODEL_DAILY_CAP` | Model calls per UTC day across the whole site | 2000 |
| `STUDIO_ACCESS_CODES` | Pro codes, as `CODE:limit[:YYYY-MM-DD],...` | unset |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `QUOTA_NAMESPACE`, `QUOTA_HASH_SECRET` | Usage counts that survive a restart; set all four | unset (counted in memory) |
| `EDGE_SECRET` | Trusting Cloudflare's visitor address; needs a matching Cloudflare rule ([settings](docs/gtm/08-beta-launch.md#5-usage-counts-settings-spec-009)) | unset |
| `WAITLIST_ONLY` | `true` shows the waitlist at `/` and puts `/try` behind an invite code | unset (product open at `/`) |
| `INVITE_CODES` | Comma-separated invite codes for `/try`; needs `QUOTA_HASH_SECRET` | unset |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Storing waitlist signups (`supabase/migrations/`) | unset (signups refused) |
| `NEXT_PUBLIC_SITE_URL` | Absolute links and share cards | `http://localhost:3000` |
| `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SELLER_NAME`, `NEXT_PUBLIC_UPI_ID` | Contact, legal and payment pages on a hosted copy | unset |

### Daily user check

`cd frontend && npm run users:daily` prints counts only (no emails, ids or buyer details) from each source whose settings are present in `frontend/.env.local` or the environment; a missing source says "not configured", a failing one makes the command exit 1. Point it at production values.

| Source | Variables |
|---|---|
| Signups, waitlist | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| Usage (model calls, free rewrites used) | the four Upstash/quota variables above |
| Visits (Cloudflare Web Analytics) | `CLOUDFLARE_API_TOKEN` (Account Analytics read), `CF_ACCOUNT_ID`, `CF_RUM_SITE_TAG`; `CF_RUM_HOST` defaults to `plainspoke.sujit.top` |
| Sales | `GUMROAD_ACCESS_TOKEN` (optional) |

### Tests

```bash
cd frontend
npm test          # node:test, about 450 tests, a few seconds
npm run lint
npm run typecheck
npm run build
```

The core logic lives in pure modules with no network access and no clock, so tests run directly under `node --test` and need no browser.

## Project layout

```
frontend/
├── app/                 Next.js App Router pages and API routes (/api/roast, /api/fix/*, /api/brief, /api/waitlist, /api/invite, /api/og)
├── components/          Shared UI: the ui/ kit, theme, providers, error boundary
├── features/            One folder per product area: components/ for screens, hooks and copy.ts beside it
└── lib/                 Pure core: no React, Next or feature imports (ESLint enforces it)
    ├── judge/           The model's reading: quoted spans, verdict, score kept inside the verdict's band
    ├── voice/           Rule signals: genericness, cliché lexicon, voice fingerprint
    ├── gate/            Junk filter: rules and word lists as data
    ├── roast/           Rule score, roast parsing, deterministic fallback, signed share cards
    ├── fix/             Questions, rewrite, invented number and name check
    ├── sources/         Source per sentence and name matching
    ├── quota/           Daily limits: the guard, and its Upstash and in-memory stores
    ├── waitlist/        Signup validation and storage
    ├── invite/          Invite codes and the /try cookie
    ├── vault/           Fact vault: pure model, browser storage, export/import
    ├── channels/        Per-network character counting and fitting
    ├── llm/             Gemini, with Groq as the backup for questions and rewrites, over REST behind a small LlmClient interface
    └── prompts/         Prompts live here as data, never inline in code
specs/                   Spec-driven feature work: spec → plan (ADRs) → tasks
docs/                    Product specs, brand, research
```

## Roadmap

What is left before and after launch: [docs/ROADMAP.md](./docs/ROADMAP.md).

Private beta: waitlist open, invites sent by hand.

- [x] Specifics check, red pen and roast
- [x] A model reads the post, with an honest "Quick check only" fallback ([spec 015](./specs/015-model-judge))
- [x] Fix it: anchored questions and a rewrite from your answers
- [x] Junk filter ([spec 002](./specs/002-junk-filter))
- [x] Fact vault in the browser, with export and import ([spec 001](./specs/001-fact-vault))
- [x] Source per sentence: every rewritten sentence shows the answer it came from, and unsourced claims are marked in red ([spec 003](./specs/003-source-per-sentence))
- [x] Monday brief (Pro): three questions about your week, one post from your answers ([spec 004](./specs/004-monday-brief))

**Coming next, open source:** `plainspoke-lint`, the specifics check as a CLI (`npx plainspoke-lint post.md`), a GitHub Action, and a README badge. **Not released yet.** Watch the repo to hear when it ships.

## Contributing

Bug reports, cliché suggestions for the lexicon and fixes are all welcome. The cheapest useful contribution is **a real post that got the wrong score**: [open an issue](https://github.com/Blacksujit/plainspoke/issues/new/choose) with the text and the score you expected.

Before writing code, read [CONTRIBUTING.md](./CONTRIBUTING.md). Features go spec first, and small, tested PRs get merged fastest.

## License

[MIT](./LICENSE). Use it, fork it, self-host it.

<p align="center"><sub>If Plainspoke struck something out of your next post, a ⭐ helps other people find it.</sub></p>
