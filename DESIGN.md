# DESIGN.md: Plainspoke "red pen"

The product is an editor marking up your post. Every screen should look like that: quiet ink on paper, and red only where the editor speaks.
Source of truth for tokens: `frontend/app/globals.css` (`.theme-paper`). History and rationale: `docs/mvp/02_SLOP_SCORE_SPEC.md` §8.

## Overview
- One job per screen, and each step **replaces** the one before (spec 007). One filled button per screen:
  **Tell us what happened / I have a draft → Fix it → Next (one question at a time) → Post on LinkedIn**.
- The output is the UI: the user's own post, marked up, is the result. No dashboards around it.
- Progressive disclosure: the next step appears only after the user acts. Nothing below the fold competes with the flow.
- Screens are drawn on the design canvas (https://claude.ai/artifact/N7Zdgerg9Ro6AjghKimVFe), phone 390 and desktop 1440.
  A built screen counts as done only when it matches its canvas screen. Desktop keeps the phone's order in one column,
  except Home, which puts the example beside the headline.

## Colors
OKLCH, defined once in `:root`. `.theme-paper` points the shared names (`--background`, `--foreground`, ...) at them.
| Token | OKLCH | Use |
|---|---|---|
| paper `--paper` | `oklch(.972 .012 85)` | page background |
| sheet `--sheet` | `oklch(.99 .008 85)` | the post, inputs, panels |
| ink `--ink` | `oklch(.24 .02 260)` | text, primary buttons, sheet edge, focus outline |
| pencil `--pencil` | `oklch(.5 .02 260)` | secondary text, counters, input edges |
| hairline `--hairline` | `oklch(.88 .012 85)` | sheet rules, list separators; never the only edge of an input |
| pen `--pen` | `oklch(.56 .2 28)` | **editor marks only**: strikes, score circle, margin notes, "check this"; also error text and chip hover |
| highlight `--highlight` | `oklch(.93 .13 100)` | second accent: highlighter behind flagged phrases only, never a button fill or text colour |
| tape `--tape` | `oklch(.87 .06 90)` | the tape strip on the taped sample card |

Red never decorates UI chrome (no red buttons, labels, links or focus rings). Fixed values: the paper look does not switch with dark mode.
No pure black or white, except the UPI QR code, which stays black on white so cameras read it.

Also banned: eyebrow labels, section numbers, em-dashes in UI copy, filler words (Elevate, Seamless, Unleash), grey-bordered cards, tinted icon squares. Every control: 8 interactive states + loading/empty/error.

## Typography
- Headline: Anton 400 (`.font-display`, `--font-display`), uppercase where the mockup does, tight leading (0.9).
- Body/UI: Sofia Sans.
- Caveat 500/700 (`.font-hand`, `--font-hand`), 21px and up: only for the editor's handwriting (logo, score, verdicts, margin notes, stamp tag). Notes stay under 3 words.
- All fonts are OFL and loaded with next/font (self-hosted at build).
- Measure ≤ 60ch for prose.

## Elevation & depth
- No shadows, except a hard offset ink shadow (no blur) on buttons and the taped card. The sheet has a 1px ink edge.
- Radius 4px max.

## Components
- **Primary button**: ink fill, paper text, 4px radius, no arrow glyph, 52px tall, 18px bold, full width on phones. One per
  screen, at the bottom of the screen; secondary links sit above it (canvas Share, founder's edit). An open Pro panel has its own.
- **Secondary**: 1px ink outline, or a text link with underline offset 4.
- **Tap target**: 44px tall on phones. Links inside a sentence are exempt.
- **Chip**: 1px pencil border; hover turns border and text red.
- **Sheet**: panel with hairline rules; the textarea line-height equals the rule spacing (32px).
- **Margin note**: Caveat, red, slight rotation (−2°).
- **Question card**: the quoted phrase highlighted (highlighter + strike), the question in ink, a one-line input on a pencil rule.
  One question per screen with "1 of 3", Next (primary), Skip and "Write it now" (links).
- **Wait state**: shows the user's own words being worked on, never a spinner alone; after 8 s it says it is slow.
- **Step heading**: every step has one h1 that takes focus when the step changes.
- **Plan row**: pricing is one ruled list: name, what's in it, price and button.
- **Pro panel**: opens only on a tap that needs Pro, next to what was tapped. Never on arrival, never two.

## Motion
One moment per state change: the red strike / circle draws in (0.45–0.6s, `cubic-bezier(0.16,1,0.3,1)`). Everything else moves with transform or opacity only. `prefers-reduced-motion` disables drawing and smooth scrolling. No scroll-jacking, no parallax.

The bird's scenes below are the one exception to "one moment per state change".

## The bird
Approved 2026-12-23 on the onboarding canvas. A round red bird with a pen-nib beak, long legs and a quill crest. It is the editor, so it may be red.

- **It works, it does not decorate.** It appears only to strike, write, carry a thread or fetch a fact. No bird on pricing, account, legal or error-only screens.
- **One bird per screen.** At rest it stands on the edge of the sheet, never on top of words or controls.
- **Colours**: pen red body, ink legs and beak, and one darker pen red for wings and tail, `oklch(0.45 0.165 28)`. That shade is used nowhere else.
- **Four scenes**: it flies and leaves a fading ink line; struck filler words fall and the gaps become our questions; a red thread ties each line of the post to what the person said; saved facts are paper cards tossed onto the sheet.
- **It never blocks.** Every action works at once by click, tap or keyboard while it is still moving. A second action finishes the first.
- **Reduced motion**: show the finished marks and a still bird.
- **Moving scenes that repeat need a Pause control.** A scene on a real screen plays once, then rests.
- **Libraries**: Matter.js (loose words, cards) and perfect-freehand (ink), both MIT, about 38 KB gzipped, loaded only on screens that use them.
- The bird is hidden from screen readers. What it writes is real text.

## Do's and don'ts
- Do quote the user's own words back to them.
- Do show before → after scores side by side.
- Don't use uppercase eyebrows, mono labels, gradients, emoji, or "→" on buttons.
- Don't show pricing, FAQ or marketing sections on the homepage.
- Don't add a third accent colour. Yellow is the only second accent, and only as the highlighter.

## Phone-test findings (2026-12-09, PR #30) — apply in the UI pass, after features

Founder tested slice 1 on a phone. These are requirements for the proper UI/UX build; none is being coded now.

1. **Show the pipeline.** Every wait names real stages in plain words (reading, finding what's missing, writing in your voice, checking every line is yours). Buttons must visibly lead somewhere; no silent transitions.
2. **No technical or legal copy on screens.** No AI vendor names, no "AI handles this" or privacy lines in the flow. Terms and Privacy live in the footer only.
3. **Rename and rethink "Paste".** It means "send for scoring", which a user can't guess. Decide the action (likely score on paste) in the spec.
4. **Mobile movement is rough.** Screen-to-screen jumps, scroll position and layout shifts need a pass at 360 to 430. Note which screen: not yet identified.
5. **Viral feel is not there yet.** Home-as-product, the reveal and the share card (see the 12-09 direction in HANDOVER) are still the plan.
6. **Plain-language copy.** Some lines are vague; audit all copy for a non-technical reader.
