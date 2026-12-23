/** What the bird scribbles under a struck phrase. It never repeats the first word of the question printed below it. */
export function marginNote(question: string): string {
  return /^\s*how\b/i.test(question) ? "meaning?" : "how?";
}
