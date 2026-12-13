# Spec 020: design refresh ("funky, creative, visual-designer")
Status: APPROVED. Direction A (editor's desk) and yellow second accent chosen by founder 2026-12-13. Plan and tasks in this folder await approval.

## 1. Why
Founder 12-13: cannot see the vibe in the UI. Wants it funky, creative, made like a visual designer would, striking enough that a creative person is triggered and wants to pay.
Evidence (docs/research/design-refresh/FINDINGS.md): Home is paper-and-red-pen and has a point of view; /waitlist is near-black and feels like another product; on a 390px phone the red-pen example disappears, so the first screen is a headline, an empty box and a grey button.
Honest limit: nobody has shown that design makes people pay. A better look is a bet. Section 7 says how we find out.

## 2. Who it is for
Independent consultants, coaches and founders who post weekly to win work (spec 018). Many are creative. They judge a tool by its taste in the first 5 seconds.

## 3. The idea: "the editor's desk"
The product is a red pen on a messy desk. Make the page feel like that desk, loud and hand-made, not a SaaS template.
- Marks are the hero. Real struck phrases, handwritten margin notes, circled words, arrows, a tilted rubber-stamp verdict ("SAYS NOTHING" / "SOUNDS LIKE YOU"). Hand-drawn, slightly off-grid, each a little different.
- Paper collage. Draft shown as a taped, slightly rotated paper card; stickers and a highlighter-yellow swipe over key words. One hand-drawn illustration set in our own pen style, no stock art, no fake screenshots.
- Type with attitude. Huge condensed headline (already ours) plus handwriting for notes. Candidate display faces to check licence and weight (Fontshare, free): decide in the direction round. No new paid font.
- Colour. Paper cream, ink black, pen red stay. Proposed addition: one highlighter yellow. This breaks the earlier "one accent" rule in DESIGN.md: founder decides.
- Motion, only when it means something: strikes draw themselves on load, stamp lands with a small thud, sample draft types itself and gets marked. prefers-reduced-motion shows the final state.
- The share card (marked page) is the growth artifact: it must look like something a designer would post. Folded into this spec as phase 3.

## 4. "Triggered", defined
The visitor sees their own writing marked within 5 seconds, without typing: a tap-to-try sample draft on Home and on /waitlist that marks itself, plus "paste yours" beside it. The reaction we want is "that is my sentence" or "it missed", not an accusation. Copy rule stays: say "generic phrases", never call a person's post AI.

## 5. Scope
In: Home, /waitlist, pricing, header/footer, the marked result page and share card, mobile first (390) and desktop (1440). One mood across all.
Out: new features, new model calls, payments logic, prices, vault/voice/013/014, any paid tool or paid asset. No tech or AI-vendor copy on screens (memory no-tech-copy-in-ui).

## 6. Plan (founder approves each step)
1. Direction round, no app code: 3 static HTML mockups of Home at 390 and 1440 in docs/design/020/ (A: editor's desk collage, B: loud type + stamp, C: zine / risograph two-colour). Founder picks one or mixes.
2. Write the chosen direction into DESIGN.md (tokens, type, mark styles, motion, share card) and a PLAN + TASKS in this folder. Founder approves.
3. Build in small PRs, each browser-checked at 390 and 1440, reduced-motion checked, no overflow, tests green:
   a. tokens + type + unify /waitlist with Home
   b. marks, stamp and tap-to-try sample on Home and /waitlist (mobile shows it too)
   c. marked result + share card
   d. pricing page
4. Gates per PR: npm test, tsc, lint, build, Lighthouse accessibility/perf on Home (design must not cost load time or contrast), screenshots in the PR.

## 7. How we know it worked
Not "looks cool". Measure after deploy, on the waitlist page: share of visitors who tap the sample or paste, share who leave an email, share who open a pay link. Compare with the current page numbers (capture them first from the live waitlist and Supabase rows; pass bar from 019 still applies: 2 of the next 10 pasters leave an email, 1 pays in 14 days). If looks improve and payments do not, the problem is the offer or audience, not the paint.

## 8. Risks
- Funky can cost trust with a conservative consultant. Mitigation: the direction round, and show 2 or 3 real consultants the mockups before building.
- Heavy art and animation slow mobile. Mitigation: SVG/CSS only, budget set in plan.
- Accessibility: handwriting and red on cream must meet contrast; marks must not be the only carrier of meaning.
- Font licences: verify each before use.
- Scope creep into features: not allowed here.

## 9. Decisions and open questions
Decided 12-13: direction A (editor's desk, docs/design/020/a-desk.html); highlighter yellow is a second accent.
Still open: can 2 or 3 consultants see the mockups before build (does not block tokens, blocks PR b).
Original questions:
1. Highlighter yellow as a second accent: yes or no?
2. Is a tilted, collage "desk" look right, or do you picture something else (e.g. brutalist, riso zine)? One reference site helps most.
3. Can you show the mockups to 2 or 3 consultants before we build?
