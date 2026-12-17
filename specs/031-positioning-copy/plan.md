# 031 Plan: positioning copy

Spec: specs/031-positioning-copy/spec.md. Copy only: no change to scoring, bands' ranges, questions, rewrite, tracing,
prices or routes.

## 1. Architecture
Shown copy lives in two kinds of place today:
- **Copy modules** (data only): `features/redpen/copy.ts`, `features/offer/content.ts`, `lib/roast/share.ts`,
  `lib/roast/band.ts` (titles), `lib/prompts/roast.ts`.
- **Inline in components/pages**: `app/api/og/route.tsx`, `app/r/page.tsx`, `app/layout.tsx`,
  `app/legal/terms/page.tsx`, `features/roast/components/PenScore.tsx` (aria-label), `ShareBar.tsx` (share title).

Each string is edited where it lives. Moving inline strings into copy modules is a refactor, not in the spec, so not done.

## 2. ADRs

### ADR-1: the guard test checks shown text, not raw source
- Context: "slop" is also an internal name (`key: "slop"`, `slopReport`, doc comments, the `common-words` list). A plain
  file grep would fail on those, and renaming internals is out of scope (spec sec 2).
- Decision: one test, `test/noSlopWord.test.ts`, in two parts.
  1. Copy modules are imported and every string value they export is walked recursively (functions are called with a
     sample score and headline). Object keys are not checked, so `slop:` keys pass and their values are checked.
  2. Inline files (the six above) are read as text, comments removed, then checked for whole-word `slop`/`sloppy`,
     case-insensitive. `\bslop\b` does not match `slopReport`, so identifiers pass.
- Consequences: new copy in those files is guarded; copy in new files is not, until added to the test's list.
  Comments may keep the word (they are not shown).

### ADR-2: model text is guarded by the prompt, not by rewriting output
- Context: the roast headline and lines come from the model. Post-filtering its text would change sentences after the
  fact and could break the quoted phrases the lines must contain.
- Decision (approved 2026-12-18): rename the role in the prompt and add a "never use slop/sloppy" rule,
  like the existing no-AI rule. The guard test checks the prompt string itself.
- Consequences: not a hard guarantee. A post that itself contains "slop" can still be quoted back. Checked on staging
  with 3 real roasts (sec 4).

## 3. Compliance check
- Spec C1/C2/C4: covered by T2-T5. C3 withdrawn: no price/plan/pay file is touched (T6 checks the diff).
- Constitution / CLAUDE.md: prompts stay in `lib/prompts` (not hardcoded); no new dependency; typed TS; no duplicate copy.
- Conflict: none. The two added spec lines were approved 2026-12-18.

## 4. Tasks
- [x] T1 Guard test first (ADR-1), added to the package.json test list. Run: fails on today's code, listing each hit.
- [x] T2 [P] C1 in copy modules: redpen copy (live score, score label, result title), share text, offer content (3 lines).
- [x] T3 [P] C1/C2 inline: og card, /r page and title, terms, PenScore aria-label, ShareBar title, layout title and
      description.
- [x] T4 Spec amendment (approved): band title, roast prompt role + rule.
- [x] T5 Gates: T1 passes; npm test (count = before + new), lint, typecheck, next build.
- [x] T6 Diff check: no price, plan, pay, scoring or route file changed. "Never say" table from research 10 grepped.
- [x] T7 Staging at 390 and 1440 px: landing, roast result (3 real roasts, read the model text), /api/og, /r, /pricing,
      /waitlist. Then mark #82 ready via scripts/pr.sh.

## 5. T7 result (2026-12-18, staging after #85)
- /, /pricing, /waitlist, /r, /try at 390 and 1440 px: rendered text has no "slop"/"sloppy", no horizontal overflow; title "Plainspoke: posts only you could have written".
- Prices unchanged: /pricing shows the same Rs 149 and Rs 999 figures as production.
- 3 real roasts via /api/roast (generic 100, specific 10, mixed 25), all source "ai": the model wrote "template"/"filler", never "slop". The only "slop" seen was the internal band key and a quote of the user's own words (ADR-2).
- /try result: "MOSTLY TEMPLATE" stamp; aria-label "Generic score 100 out of 100, lower is better: Mostly template".
- /api/og: "SPECIFICS CHECK", "Check yours", "Plainspoke · Specifics check".
- Seen, out of scope: the mixed roast's "translation" misread the post ("tweeted", "views" for LinkedIn replies).
