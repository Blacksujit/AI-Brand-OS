/** Text for sharing a score card on X or by copy-link. Pure, so node:test can run it. */
export function shareText(score: number, headline: string): string {
  return `My draft's generic score: ${score}/100.\n\n"${headline}"\n\nCheck yours:`;
}

/** Text for sharing a finished rewrite: the score drop and the phrases it cut. */
export function fixShareText(before: number, after: number, cut: readonly string[]): string {
  const phrases = cut.map((phrase) => `"${phrase}"`).join(", ");
  return `Took my post from ${before}/100 generic to ${after}/100.\n\nCut: ${phrases}.\n\nFix yours:`;
}

/** Words on the share page (/r) and its preview image. */
export const SHARE_PAGE_COPY = {
  scoreEyebrow: "Someone checked their post",
  fixEyebrow: "Someone fixed their post",
  neutralTitle: "How generic is your post?",
  neutralLine: "Paste it. See which lines sound like everyone else's.",
  description: "Paste any post. See which lines sound like everyone else's, then fix them with your own facts.",
  cutLabel: "Cut from the draft",
  fixScore: (before: number, after: number): string => `Generic score ${before}\u00A0→\u00A0${after}`,
  fixTitle: (before: number, after: number): string => `Took a post from ${before} to ${after} generic`,
  cta: "Fix yours",
  ctaNote: "Free score. No signup.",
} as const;
