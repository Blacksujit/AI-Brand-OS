/** Question words that still make sense alone in a margin, in English. */
const ALONE: ReadonlySet<string> = new Set(["what", "who", "how", "when", "where", "why", "which"]);

/** What the bird scribbles beside the struck phrase: the question's own first word, or "how so?". */
export function marginNote(question: string): string {
  const first = /^[a-z]+/i.exec(question.trim())?.[0].toLowerCase() ?? "";
  return ALONE.has(first) ? `${first}?` : "how so?";
}
