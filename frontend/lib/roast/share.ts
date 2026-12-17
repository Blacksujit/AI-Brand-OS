/** Text for sharing a score card on X or by copy-link. Pure, so node:test can run it. */
export function shareText(score: number, headline: string): string {
  return `My draft's generic score: ${score}/100.\n\n"${headline}"\n\nCheck yours:`;
}
