# Implementation Plan: The score knows common sayings

**Spec**: [spec.md](./spec.md) | **Status**: approved by the founder 2026-12-08
**Branch**: `008-score-sayings` from `origin/main`, separate from the Groq backup

## ADR-001: one function scores every post

`slopReport` in `lib/roast/score.ts` passes both lists to the scorer. The live score, the questions route,
Studio and the voice measures call the scorer directly today with the phrase list; they move to `slopReport`,
so no caller can miss the new list (FR-005). `scoreGenericness` stays pure and takes sayings as an optional
third argument, so its current tests stay valid. *Rejected*: adding sayings to `AI_CLICHE_LEXICON`. It is
smaller, but the page would call a saying a "stock AI phrase", and sayings would share that signal's 48-point cap.

## ADR-002: apostrophes match in the pattern, the post is never changed

Where a phrase has `'`, the pattern accepts `'` or `’`. This applies in three places: `findCliches`,
`markupSegments` and `findInPost` (the quote above a question). The visitor's own text is shown as typed.
*Rejected*: replacing curly apostrophes in the post first, because marks and quotes must match the original.

## ADR-003: sayings are whole phrases in a data file

`lib/voice/sayings.ts`, 45 entries after the SC-002 check. Where one saying has common variants, each is its own entry,
and no entry contains another, so one line is never counted twice. No wildcards: they are how good lines get
marked wrongly. The list is cut by the SC-002 check before it ships.

## ADR-004: score 0 is a layout choice in the page

At 0, `RoastCard` shows the new message and the Fix it button above the notes, and the lower Fix it box is
hidden, so there is one Fix it button. Once the questions are open, the button goes away as it does today.
No API change.

## Files

`lib/voice/{sayings,genericness,metrics}.ts` · `lib/roast/{score,markup}.ts` · `lib/fix/core.ts` ·
`lib/prompts/roast.ts` · `features/roast/{copy.ts,components/RoastCard.tsx}` ·
`features/redpen/components/{LivePenInput,RedPenFlow}.tsx` · `app/api/{fix/questions,studio/generate}/route.ts` ·
tests beside them

## Risks

- A good line marked wrongly: SC-002, and full phrases only.
- Slower typing, because about twice as many patterns run: SC-003. If it is measurably slower, compile the
  patterns once.
- Draft PRs #21 (talking) and the Groq backup edit some of the same files. Whichever merges later is rebased.

## Rollback

Revert the one PR. Nothing is stored, so there is no data to undo.
