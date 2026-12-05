# DESIGN.md — BrandOS "red pen"

The product is an editor marking up your post. Every screen should look like that: quiet ink on paper, and red only where the editor speaks.
Source of truth for tokens: `frontend/app/globals.css` (`.theme-paper`). History and rationale: `docs/mvp/02_SLOP_SCORE_SPEC.md` §8.

## Overview
- One job per screen. One primary button per state: **Roast it → Fix it → Rewrite → Post it**.
- The output is the UI: the user's own post, marked up, is the result. No dashboards around it.
- Progressive disclosure: the next step appears only after the user acts. Nothing below the fold competes with the flow.

## Colors
| Token | Hex | Use |
|---|---|---|
| paper `--background` | `#F4F6F8` | page background |
| sheet `--paper-sheet` | `#FFFFFF` | the post, inputs (ruled in rule blue) |
| ink `--foreground` | `#1D2433` | text, primary buttons |
| pencil `--muted-foreground` | `#6B7385` | secondary text, counters |
| correction red `--pen-red` | `#D62F22` | **editor marks only**: strikes, score circle, margin notes, "check this" |
| highlighter `--highlighter` | `#FFE45C` | behind flagged phrases |
| rule blue | `#B9CBE4` | sheet lines |
Red never decorates UI chrome (no red buttons, no red links). Fixed values: the paper look does not switch with dark mode.

### v2 tokens (approved, not yet in code: spec `docs/mvp/05_V2_SPEC.md` §8)
OKLCH in `:root` only, one accent, no pure black/white. Warm paper replaces the cool grey; hairlines replace rule blue and the hard offset shadow.
| Token | OKLCH |
|---|---|
| paper | `oklch(.972 .012 85)` |
| sheet | `oklch(.99 .008 85)` |
| ink | `oklch(.24 .02 260)` |
| pencil | `oklch(.5 .02 260)` |
| hairline | `oklch(.88 .012 85)` |
| pen (only accent) | `oklch(.56 .2 28)` |
| highlight | `oklch(.93 .13 100)` |

Also banned in v2: eyebrow labels, section numbers, em-dashes in UI copy, filler words (Elevate, Seamless, Unleash), grey-bordered cards, tinted icon squares. Motion: transform/opacity only, `cubic-bezier(0.16,1,0.3,1)`, reduced motion = ≤150 ms crossfade. Every control: 8 interactive states + loading/empty/error.

## Typography
- Headline: Sofia Sans Extra Condensed 800, tight leading (0.9).
- Body/UI: Sofia Sans.
- Nanum Pen Script ≥ 24px: only for the editor's handwriting (score, verdicts, margin notes).
- Measure ≤ 60ch for prose.

## Elevation & depth
- No soft shadows. The sheet has a 1px ink edge and a hard 2px offset.
- Radius 4px max.

## Components
- **Primary button**: ink fill, paper text, 4px radius, no arrow glyph.
- **Secondary**: text link with underline offset 4.
- **Chip**: 1px pencil border; hover turns border and text red.
- **Sheet**: ruled white panel; the textarea line-height equals the rule spacing (32px).
- **Margin note**: Nanum Pen, red, slight rotation (−2°).
- **Question card**: the quoted phrase highlighted (highlighter + strike), the question in ink, a one-line input on a rule.

## Motion
One moment per state change: the red strike / circle draws in (0.45–0.6s ease-out). `prefers-reduced-motion` disables it. No scroll-jacking, no parallax.

## Do's and don'ts
- Do quote the user's own words back to them.
- Do show before → after scores side by side.
- Don't use uppercase eyebrows, mono labels, gradients, emoji, or "→" on buttons.
- Don't show pricing, FAQ or marketing sections on the homepage.
- Don't add a second accent colour.
