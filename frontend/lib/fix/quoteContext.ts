/** The sentence a question is about, split around the quoted words so the pen can strike just those. Pure. */
import { splitSentences } from "@/lib/sources/text";

export interface QuoteContext {
  before: string;
  quote: string;
  after: string;
}

/** Characters kept on each side of the quote. Talked drafts often have no full stops, so one "sentence" can be the whole draft. */
export const QUOTE_CONTEXT_MAX = 80;

function tail(text: string): string {
  if (text.length <= QUOTE_CONTEXT_MAX) return text;
  const kept = text.slice(-QUOTE_CONTEXT_MAX);
  const space = kept.indexOf(" ");
  return space === -1 || space === kept.length - 1 ? "…" : `…${kept.slice(space)}`;
}

function head(text: string): string {
  if (text.length <= QUOTE_CONTEXT_MAX) return text;
  const kept = text.slice(0, QUOTE_CONTEXT_MAX);
  const space = kept.lastIndexOf(" ");
  return space <= 0 ? "…" : `${kept.slice(0, space)} …`;
}

/** The quote alone when no single sentence of the draft holds it word for word. */
export function quoteContext(draft: string, quote: string): QuoteContext {
  for (const raw of splitSentences(draft)) {
    // The server collapses spaces inside a quote (lib/fix/core.ts), so the draft is read the same way.
    const sentence = raw.replace(/\s+/g, " ");
    const at = sentence.indexOf(quote);
    if (at !== -1) return { before: tail(sentence.slice(0, at)), quote, after: head(sentence.slice(at + quote.length)) };
  }
  return { before: "", quote, after: "" };
}
