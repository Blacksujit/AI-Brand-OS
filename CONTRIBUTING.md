# Contributing to Plainspoke

Thanks for helping. Plainspoke is small and opinionated, so a few rules keep it that way.

## The easiest useful contributions

1. **A post that got the wrong score.** Open a "Wrong score" issue with the post text, the score you got and the
   score you expected. Real posts are how the lexicon and rules get better.
2. **A cliché the red pen missed.** Suggest it in an issue. A phrase gets added to `frontend/lib/voice/lexicon.ts`
   when it's common in posts *and* almost never carries meaning.
3. **A paste the junk filter got wrong.** Either a real post it refused, or junk it let through.

## Code changes

- **Talk first for anything bigger than a bug fix.** Open an issue, agree on the change, then write code.
  Features follow spec-driven development: `specs/<nnn>-<name>/` holds `spec.md` → `plan.md` (with ADRs) → `tasks.md`.
  See `specs/001-fact-vault` for a complete example.
- **Keep logic pure.** Scoring, gating, fix checks and the vault are pure modules (no network, no `Date`, no `window`).
  Inject what they need. That's why the whole suite runs in about a second.
- **Prompts are data.** They live in `frontend/lib/prompts/`, never as strings inside logic.
- **Tests first.** A bug fix comes with a test that fails before the fix and passes after.
- **Copy rules.** Plain words, no hype ("revolutionary", "unlock", "game-changing"), and no emoji in UI copy.
  Never claim more than the code actually guarantees.

## Setup and checks

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000, no API key needed
npm test
npm run lint
npm run typecheck
```

All three checks must pass. CI runs them on every PR.

## Pull requests

- Title in Conventional Commits form, 72 characters at most: `fix(gate): accept Hinglish posts`.
- One change per PR, and the smallest diff that does it.
- Say what changed, why, and how you tested it (paste the real command output). Add before/after screenshots for UI changes.
- Link the issue: `closes #123`.

By contributing you agree your work is released under the [MIT license](./LICENSE) and that you'll follow the
[Code of Conduct](./CODE_OF_CONDUCT.md).
