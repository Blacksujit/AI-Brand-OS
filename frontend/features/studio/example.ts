/**
 * A clearly labelled made-up example, so a visitor can see the studio work before pasting their own text.
 */
export const STUDIO_EXAMPLE = {
  pastPosts: `spent the weekend ripping redux out of our dashboard. 1,900 lines gone. nobody noticed, which is the point.

---

hot take: most "slow" APIs i've debugged were one missing index. not the framework. not the language. one index.

---

shipped dark mode. took 20 minutes to build and 3 days to argue about the shade of grey.`,
  shipped: `Released v0.6 of our open-source log viewer. Search now runs in a web worker, so the UI no longer freezes on files over 200MB. Added a --follow flag to tail live logs. 14 issues closed, 3 from first-time contributors.`,
  why: `People kept opening issues saying the tab crashed on big prod logs. That's the exact moment you need the tool most.`,
} as const;
