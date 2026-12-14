/** Text for sharing a score card on X or by copy-link. Pure, so node:test can run it. */
export function shareText(score: number, headline: string): string {
  return `My post scored ${score}/100 on the Slop Score\n\n"${headline}"\n\nHow sloppy is yours?`;
}
