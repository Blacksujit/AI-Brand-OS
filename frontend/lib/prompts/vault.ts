/**
 * Prompt section for the author's saved facts (spec 001 US2, research R5). Added to the rewrite user
 * prompt after the answers, only when the request carries facts.
 */
import type { RewriteFact } from "@/lib/vault/vault";

export const VAULT_PROMPT_VERSION = "vault-1";

export function buildFactsSection(facts: readonly RewriteFact[]): string {
  const pairs = facts.map((fact) => `Q: ${fact.question}\nA: ${fact.text}`).join("\n\n");
  return `## The author's saved facts
The author gave these answers on earlier posts. They are the author's own details, just like the answers above: use any that fit this post, and leave out the rest. They are not about this post unless they clearly match it. Never change their numbers.

${pairs}`;
}
