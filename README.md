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
  <a href="https://github.com/Blacksujit/AI-Brand-OS/actions/workflows/ci.yml"><img src="https://github.com/Blacksujit/AI-Brand-OS/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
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

<p align="center"><sub>A real roast from the live site. The score comes from the shape of the post, not from a model's opinion.</sub></p>

## Why this exists

AI writing tools made posting easy and reading painful. Feeds are full of "thrilled to announce", "game-changing" and "let that sink in". People scroll past them, and the authors lose the trust they were posting to build.

Asking ChatGPT to "make it sound human" doesn't help. It swaps one template for another, and to make the post vivid it often **invents things**: a 40% improvement that never happened, a customer who never said that, a lesson from a coffee that was never drunk.

Plainspoke goes the other way. It doesn't make up a better story for you. It finds the parts of your post that say nothing, asks you what actually happened, and writes the post from your answers.

## What it does

| | |
|---|---|
| **Slop Score** | A 0–100 score for how template-like a post reads. It's deterministic: the same text always gets the same score, from cliché density, sentence rhythm and other text signals. It never calls a model. |
| **Red pen** | Every cliché in the post is struck through. A short roast says what each one costs you, and a single line gives the post's actual content: *"We launched a software thing with AI features."* |
| **Fix it** | Two or three questions, each tied to a vague phrase in your post (*"what did the team actually build?"*). The rewrite uses only your answers. |
| **Invented-number check** | A number in the rewrite that you never gave sends the draft back for another try. If it survives, it's flagged in red, never quietly kept. |
| **Fact vault** | Your answers are kept as facts **in your browser** and reused in later posts, so you never answer the same question twice. You can export and import them as a file. |
| **Junk filter** | Gibberish, code, abuse or a lone emoji is turned away before anything is scored or sent to a model. |
| **One post, three channels** | The rewrite is fitted to LinkedIn, X and Threads, each counted the way that network counts characters (X weights links and wide characters). |
| **Share card** | Share your score on X or LinkedIn with a signed image card. |

It's free with no signup, and our server doesn't store your posts. They are sent to Google's Gemini API, and Google may keep them and use them to improve its products. If Gemini is busy, a rewrite goes to Groq instead. Leave out anything confidential. [Pro](https://plainspoke.sujit.top/pricing) raises the daily fix limit for people who post every week.

## How it works

```mermaid
flowchart LR
    P[Your post] --> G{Junk filter}
    G -- not a post --> X[Polite refusal, no model call]
    G -- post --> S[Slop Score<br/>deterministic]
    S --> R[Red pen + roast]
    R --> Q[2–3 questions<br/>anchored to your words]
    Q --> A[Your answers]
    V[(Fact vault<br/>in your browser)] --> W
    A --> V
    A --> W[Rewrite from your facts only]
    W --> C{Invented-number check}
    C --> O[LinkedIn · X · Threads]
```

Plainspoke is designed so that a model's mistake can't reach your post silently:

- **The score never comes from a model.** `lib/voice/genericness.ts` is a pure function over the text. Same input, same score.
- **Questions must quote your post.** A model question whose quote isn't in your text is dropped. If the model fails, deterministic questions built from the score's signals are used instead.
- **Rewrites are checked, not trusted.** A draft with numbers that aren't in your post, answers or saved facts is sent back once. Any that remain are flagged in red.
- **The app keeps working without a model.** With no API key, or when the model is down, roasts and questions fall back to deterministic versions. You get a plainer verdict, and the score stays the same.

## What we promise, and what we don't

Plainspoke is honest by design, and that includes being honest about its limits.

- ✅ We promise: the score is reproducible, every question is anchored to your text, numbers you never gave are flagged, and your facts are saved only in your browser (a rewrite sends the ones it uses to the model).
- ❌ We don't promise: that every invented *claim* is caught. Today the check catches numbers. Per-sentence sources, which show the answer each sentence came from, are being built now (spec 003).
- ❌ We don't promise that any post will go viral.

## Run it locally in a minute

You need Node 22. No API key is needed to start.

```bash
git clone https://github.com/Blacksujit/AI-Brand-OS.git plainspoke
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
| `GROQ_API_KEY` | A backup model for rewrites when Gemini is busy or over its limit | unset (no backup) |
| `ROAST_CARD_SECRET` | Signing share-card URLs | unset |
| `FIX_FREE_DAILY` / `ROAST_FREE_DAILY` | Free daily limits per visitor | see `lib/studio` |
| `STUDIO_ACCESS_CODES` | Pro codes, as `CODE:limit[:YYYY-MM-DD],...` | unset |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `QUOTA_NAMESPACE`, `QUOTA_HASH_SECRET` | Usage counts that survive a restart; set all four | unset (counted in memory) |
| `EDGE_SECRET` | Trusting Cloudflare's visitor address; needs a matching Cloudflare rule ([settings](docs/gtm/08-beta-launch.md#5-usage-counts-settings-spec-009)) | unset |
| `NEXT_PUBLIC_SITE_URL` | Absolute links and share cards | `http://localhost:3000` |
| `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SELLER_NAME`, `NEXT_PUBLIC_UPI_ID` | Contact, legal and payment pages on a hosted copy | unset |

### Tests

```bash
cd frontend
npm test          # node:test, 155 tests, about 1 second
npm run lint
npm run typecheck
```

The core logic lives in pure modules with no network access and no clock, so tests run directly under `node --test` and need no browser.

## Project layout

```
frontend/
├── app/                 Next.js App Router pages and API routes (/api/roast, /api/fix/*, /api/og)
├── features/            UI by feature: roast, fix flow, vault, offer/pricing
└── lib/
    ├── voice/           Slop Score: genericness, cliché lexicon, voice fingerprint
    ├── gate/            Junk filter: rules and word lists as data
    ├── roast/           Roast parsing, deterministic fallback, signed share cards
    ├── fix/             Questions, rewrite, invented-number check
    ├── vault/           Fact vault: pure model, browser storage, export/import
    ├── channels/        Per-network character counting and fitting
    ├── llm/             Gemini, with Groq as the rewrite backup, over REST behind a small LlmClient interface
    └── prompts/         Prompts live here as data, never inline in code
specs/                   Spec-driven feature work: spec → plan (ADRs) → tasks
docs/                    Product specs, brand, research
```

> **Legacy:** `backend/` and `docker-compose.yml` are the earlier BrandOS prototype (Python, FastAPI, LangGraph). The live app doesn't use them, and they'll be removed.

## Roadmap

Beta ships **10 December 2026**.

- [x] Slop Score, red pen and roast
- [x] Fix it: anchored questions and a rewrite from your answers
- [x] Junk filter ([spec 002](./specs/002-junk-filter))
- [x] Fact vault in the browser, with export and import ([spec 001](./specs/001-fact-vault))
- [x] Source per sentence: every rewritten sentence shows the answer it came from, and unsourced claims are marked in red ([spec 003](./specs/003-source-per-sentence))
- [x] Monday brief (Pro): three questions about your week, one post from your answers ([spec 004](./specs/004-monday-brief))

**Coming next, open source:** `plainspoke-lint`, the Slop Score as a CLI (`npx plainspoke-lint post.md`), a GitHub Action, and a README badge. **Not released yet.** Watch the repo to hear when it ships.

## Contributing

Bug reports, cliché suggestions for the lexicon and fixes are all welcome. The cheapest useful contribution is **a real post that got the wrong score**: [open an issue](https://github.com/Blacksujit/AI-Brand-OS/issues/new/choose) with the text and the score you expected.

Before writing code, read [CONTRIBUTING.md](./CONTRIBUTING.md). Features go spec first, and small, tested PRs get merged fastest.

## License

[MIT](./LICENSE). Use it, fork it, self-host it.

<p align="center"><sub>If Plainspoke struck something out of your next post, a ⭐ helps other people find it.</sub></p>
