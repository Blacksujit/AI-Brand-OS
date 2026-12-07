# Feature Specification: Look and Paywall

**Feature branch**: `005-look-and-paywall` | **Created**: 2026-12-07
**Status**: Approval delegated by the founder for the 2026-12-07 night run; not yet read by the founder.
**Input**: roadmap 06, 12-09: "DESIGN.md v2 tokens on home, result, pricing, `/pay`; paywall opens only
on a locked tap. Done when: screenshots at 1440/390, no overflow, no paywall on arrival."

## Audit (before, main at be08c24, 1440 and 390)

The layout, type and flow already follow DESIGN.md. These are the gaps.

| # | Where | Gap | Rule |
|---|---|---|---|
| A1 | all | v2 colours are in DESIGN.md but not in the code: cool grey paper, white sheets | v2 tokens |
| A2 | all sheets | blue rules and a hard 2px offset shadow | v2: hairlines instead |
| A3 | /pay, 768px and up | the QR shrinks to about 30px wide, so a phone can't scan it | bug |
| A4 | /pricing | "Get Pro" is pale cream on white: it takes its fill from the site theme, not ink | primary = ink fill |
| A5 | /pricing | three bordered cards, one with a shadow, large empty areas | v2 §8: one ruled list |
| A6 | result | up to five filled buttons at once (Rewrite, Post it, Unlock with Pro, Save my voice, Open X) | one primary per state |
| A7 | result, /brief | red "Beta" and "Part of Pro" labels, red focus rings, red bar on the fact limit | red = editor's marks only |
| A8 | all, 390 | header, footer, chips, summaries and text buttons are 20 to 34px tall | 44px targets |
| A9 | forms | one-line inputs lose their focus outline; their only edge is a faint rule | visible focus, 3:1 edge |
| A10 | /pricing | monthly/yearly are `role="radio"` buttons without arrow keys | keyboard |
| A11 | flow | smooth scrolling ignores reduced motion | motion |
| A12 | /pay, legal | /pay's title isn't in the headline face; legal and contact pages follow the dark site theme | fixed paper look |
| A13 | page title | em dash in the browser title | v2 bans |

### Every way a Pro panel opens today

| Trigger | By itself? | Decision |
|---|---|---|
| Arriving on any page, with or without a saved code | never opens | keep, and test it |
| Every free result: "Unlock with Pro" button, pitch line and code field under the locked cards; the cards can't be tapped | **yes** | opens only when X, Threads or "Already paid?" is tapped |
| Rewrite with no free fixes left, or with an expired or used-up code (402) | no, Rewrite tap | keep |
| A code the server rejects (400) | no, code submitted | keep, but show it where the code was typed |
| /brief: "Write my post" without a code, or 402 | no, button tap | keep |
| Saving or importing facts over the free limit | no, save or import tap | keep |

## User Stories

**US1 (P1): I can pay from my laptop.** The QR on `/pay/*` is at least 200px wide at every width.

**US2 (P1): nothing sells to me until I reach for it.**
1. Given any page on arrival, no Pro panel is open.
2. Given a free result, X and Threads show as locked, with no pitch and no code field.
3. When I tap X or Threads, the Pro panel opens under them, says why, links to pricing and takes a code.
4. When a code typed there is wrong, the message shows there and no second panel opens.
5. When my free fixes run out, the panel opens under the questions, as before.
6. The panel takes keyboard focus when it opens. Only one is open at a time.

**US3 (P2): it looks like one edited sheet of paper** on home, result, pricing, /pay and /brief.

## Requirements

- **FR-001** The seven v2 colours are defined once, in OKLCH, in `:root`. Paper pages use only them.
- **FR-002** Text has at least 4.5:1 contrast on paper and sheet; input edges and focus at least 3:1.
- **FR-003** Only `lockedTapped` and a failed rewrite that needs Pro can open the home panel.
- **FR-004** One filled button per state in the flow, plus "See Pro" while the Pro panel is open. The others are
  outlined or text.
- **FR-005** Standalone controls are at least 44px tall below 640px. Links inside a sentence are exempt.
- **FR-006** Prices, plan limits, UPI details, the payment link and the payment steps don't change.

## Out of scope

The Studio and the signed-in app keep the site theme. The QR stays black on white so cameras read it.
The strike still animates `background-size`: a mark over wrapped text can't be drawn with a transform.
