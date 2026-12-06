/**
 * Which saved facts go with one rewrite (spec 001 FR-006, research R2): word overlap with the
 * post, no model call. Pure: stopwords are passed in, and the only value import is VAULT_LIMITS.
 */

import { VAULT_LIMITS, type Fact, type RewriteFact } from "@/lib/vault/vault";

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;
const MIN_WORD_LENGTH = 3;

function words(text: string, stopwords: ReadonlySet<string>): Set<string> {
  const found = new Set<string>();
  for (const [word] of text.toLowerCase().matchAll(WORD)) {
    if (word.length >= MIN_WORD_LENGTH && !stopwords.has(word)) found.add(word);
  }
  return found;
}

/**
 * The `limit` facts sharing the most distinct post words (in the answer or its question), then
 * newest first, then by id, so the same input always gives the same order.
 */
export function selectFacts(
  facts: readonly Fact[],
  post: string,
  limit: number,
  stopwords: ReadonlySet<string>,
): Fact[] {
  const postWords = words(post, stopwords);
  const scored = facts.map((fact) => {
    const factWords = words(`${fact.text} ${fact.question}`, stopwords);
    let score = 0;
    for (const word of postWords) if (factWords.has(word)) score++;
    return { fact, score };
  });
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      Date.parse(b.fact.givenAt) - Date.parse(a.fact.givenAt) ||
      (a.fact.id < b.fact.id ? -1 : a.fact.id > b.fact.id ? 1 : 0),
  );
  return scored.slice(0, limit).map(({ fact }) => fact);
}

/**
 * The facts a rewrite may use: the first `VAULT_LIMITS.freeFacts` without Pro, all with Pro
 * (FR-011, ADR-004). The server applies it whatever the browser sent.
 */
export function freeAllowance<T>(facts: readonly T[], pro: boolean): T[] {
  return pro ? [...facts] : facts.slice(0, VAULT_LIMITS.freeFacts);
}

/** What a rewrite request carries: no ids or dates (data-model.md `RewriteFact`). */
export function toRewriteFacts(facts: readonly Fact[]): RewriteFact[] {
  return facts.map(({ text, question }) => ({ text, question }));
}
