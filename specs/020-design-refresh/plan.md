# Plan 020: design refresh, direction A (editor's desk)
Spec: spec.md. Mockup: docs/design/020/a-desk.html (+ shots). Status: DRAFT, awaiting founder approval.

## 1. Decisions
- D1 Look: paper cream, ink, pen red, highlighter yellow (second accent, founder 12-13). Taped card, red strikes, margin notes, rubber stamp, hard offset shadow on buttons.
- D2 Fonts, all OFL, loaded with next/font/google (self-hosted at build, no runtime request to Google): Anton (headline, uppercase), Caveat 500/700 (handwriting: notes, stamp tag, stickers), Sofia Sans stays for body and UI. Inter from the mockup is NOT added.
- D3 One mood: /waitlist loses its near-black theme and uses the same paper theme as Home. No dark mode for these pages (paper look is already fixed against dark mode in DESIGN.md).
- D4 Marks are CSS only (pseudo-element strikes, box-shadow circles, rotated spans). No images, no JS animation library. Stamp, strikes, notes animate once on load or on tap; reduced motion shows the final state.
- D5 Meaning never lives in colour or handwriting alone: struck text keeps `<del>`-style semantics or an aria-label naming the phrase and the note ("generic phrase: since when?"); the stamp text is real text.
- D6 Sample draft is static text, marked client-side from a fixed list (no model call, no new quota). Tap "Mark this sample" re-runs the animation; "Paste mine" focuses the box. On waitlist the existing rule-based demo (019) stays; the sample sits above it.
- D7 Mobile first: marks must be visible at 390 without scrolling past the headline plus one screen; notes flip to right-aligned under 600px (as in mockup); no horizontal scroll (measure scrollWidth).

## 2. Design-system changes (DESIGN.md)
Written in the same PR as a. Rules that change: second accent allowed (yellow = highlighter only, never a button fill or text colour); hard offset shadows allowed on buttons and the taped card only; radius stays 4px; Anton and Caveat replace Sofia Sans Extra Condensed and Nanum Pen Script for headline and handwriting. Rules that stay: red only for editor marks (stamp counts as a mark), no em dashes in UI copy, no tech copy, one primary button per screen, 44px tap targets.

## 3. Tokens
Keep `--paper --ink --pencil --pen --highlight` in globals.css (highlight already exists). Add `--tape` (oklch about .87 .06 90), `--font-display`, `--font-hand`. Contrast check: ink on paper, ink on highlight, pen red on cream at 19px+ bold (large text, needs 3:1) and at note size (Caveat 21px bold counts as small: needs 4.5:1, verify; darken pen for notes if it fails).

## 4. Build order (one PR each, from origin/main)
a. Tokens, fonts, DESIGN.md, unify /waitlist theme with Home, header/footer restyle.
b. Home and /waitlist hero: taped sample card, strikes, notes, circle, stamp, "Mark this sample" / "Paste mine", sticker; LivePenInput styling.
c. Marked result page and share card (OG image stays server-rendered; check it still builds and the card reads at 1200x630).
d. Pricing page.

## 5. Performance and accessibility budget
Fonts: 2 new families, subset latin, weights limited (Anton 400, Caveat 500+700) so about 4 font files; `display: swap`. Lighthouse on Home at mobile: accessibility >= 95, performance not lower than the current baseline minus 3 points (baseline captured in T0). No new JS dependency. CLS must stay 0 for the sample card (reserve its height).

## 6. Measurement (spec section 7)
T0 baseline before PR a merges: waitlist rows in Supabase (count, last 14 days), visits if any analytics exist (if none, say so: visits unknown). After PR b is live, repeat. Judged only against the 019 pass bar.

## 7. Risks
Funky look may cost trust with conservative consultants: show mockups to 2 or 3 before PR b. Caveat at small sizes is hard to read: notes are 21px+ and short (3 words max). Text-shadow or filters on the stamp can blur on low-end Android: use plain border and rotate.
