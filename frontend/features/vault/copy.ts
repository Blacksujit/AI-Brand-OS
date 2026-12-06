/** UI copy for the fact vault. Data only. Spec: specs/001-fact-vault/spec.md (US1). */

function facts(count: number): string {
  return `${count} ${count === 1 ? "fact" : "facts"}`;
}

export const VAULT_COPY = {
  save: {
    prompt: "Keep these answers for next week?",
    button: "Save my answers",
    saved: (added: number) => `Saved ${facts(added)}.`,
    alreadySaved: "Already in your vault.",
    notStored: "Kept for this visit only: this browser won't let us store them.",
  },
  sheet: {
    title: (count: number) => `Your facts (${count})`,
    questionLabel: "You were asked:",
  },
} as const;
