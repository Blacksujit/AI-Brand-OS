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

## Layout
Founder's rule (2026-12-24): buttons, spacing and layout match on every screen and at every width. Drawn on the onboarding canvas, page "Journey".

- **Spacing**: 4 8 12 16 24 32 48 72. No other margin, padding or gap.
- **One map for every page**, landing, pricing, pay, sign-in and legal included (2026-12-24). `JOURNEY_COLUMN` is the only centred column, so the left edge never moves between pages: 24px on phones, 120px at 1440. One header (60px and a hairline, no tagline), one page headline size (40, 56, 80), one footer.
- **Second column on any page**: `DESK_COLUMNS` and `DESK_ASIDE` (752 and 400, 48 between). Reading text stops at 752px.
- **Two button heights at every width**: 52px with 18px text (`LARGE_*`), 44px with 16px text (the rest, and links standing alone). Buttons offered side by side or in one list share a height.
- **Looks tappable, is tappable**: a box with an ink edge is a button, a field or a sheet. Labels have no box. Signed in, every page has the same three links (header, or tab bar on phones).
- **Order of work**: place the screen on this map first, in code, then draw on top of it. A drawing never brings its own widths or gaps. `features/layout/spacing.test.ts` fails when a page leaves the map.
- **One column** under 1200px: 24px sides, 560px wide at most, centred.
- **Same skeleton on every journey screen**, top to bottom:
  1. Header, 60px and a hairline.
  2. 24px, then the headline slot: always two lines. Either a two-line headline, or one line (handwritten note or progress) and a one-line headline.
  3. The perch, 72px: the bird stands on the first sheet, 16px from its right edge. A screen without the bird puts its helper text here.
  4. The first sheet. It starts at 237px on every phone screen and 269px from 768px up.
  5. Sections, 24px apart, each opening with a 44px heading row. Cards in a stack are 12px apart. Helper text is 16px under its sheet.
  6. The dock: the main button, 24px above the screen edge or the tab bar, and it stays there while the page scrolls. Links sit above it.
- **Headline**: 40px (36px under 360px, 56px from 768px), two lines at most.
- **Button in the dock**: one per screen, 52px, full column width. Filled, except where the cards are the choice (Start): then outlined. From 1200px there is no dock (see Desk).
- **Bird**: 72px tall on phones, 120px from 768px, 144px from 1200px. No other size at rest.
- **Tab bar**: Home, Write, Facts, 56px, under 768px. From 768px the same three links are in the header.
- **Desk, from 1200px** (`desk:` in Tailwind, `useDesk` in code):
  - 1200px wide. Two columns, 752 and 400 with 48px between and a hairline before the second: the work on the left, what is saved on the right. Facts is a wall of three tiles instead, 24px apart, and the form to add one is always the first tile.
  - The headline is 80px with no tightened letter spacing. The first sheet starts at 293px and has 32px padding.
  - The main button is as wide as its words and ends the sheet it belongs to, 32px under the rest. On the first visit, where the sheet is the field, it is 24px under it.
  - Facts lie in a loose pile at 28/32. Picked ones shrink to three equal places on the sheet, 96px tall; the pile keeps their spot open.
  - Header: 18px links, 32px apart.
- **Finished post**: under 1200px each card has its own thread lane in the 72px at the right of the sheet. From 1200px the sheet is 700px, the threads get 100px and the cards 400px, in line with the second column.
- **Long work on a desk** (marked draft, finished post): the button row stays at the bottom of the window until its own place scrolls into view.
- **Start** (first screen of /try): three cards and an outlined "I have a draft". From 1200px the cards are three tiles, 24px apart, each with its first question in red handwriting at the bottom. "Have an access code?" stays on this screen: the receipt sends buyers here.
- **After** (once the post is out): the weeks in the sheet with "See my home"; what was kept from this post under it, or in the second column on a desk. "Week one" is said only when nothing shows an earlier post.
- **Text sizes**: 18/24 body, 16/24 small, 24/32 price, 32/40 handwritten note, 24/24 fact card.
- Check every screen at 320, 360, 390, 430, 768, 1200 and 1440: no sideways scroll, no cut text.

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
