/** UI copy for the fact vault. Data only. Spec: specs/001-fact-vault/spec.md (US1, US3, US4). */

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
    edit: "Edit",
    delete: "Delete",
    save: "Save",
    cancel: "Cancel",
    editLabel: (question: string) => `Your answer to: ${question}`,
    editButtonLabel: (text: string) => `Edit fact: ${text}`,
    deleteButtonLabel: (text: string) => `Delete fact: ${text}`,
    problems: {
      empty: "A fact can't be empty. Use Delete to remove it.",
      tooLong: (max: number) => `Keep it under ${max} characters.`,
      missing: "This fact is no longer in your vault.",
    },
    notStored: "Changed for this visit only: this browser won't let us store it.",
  },
  file: {
    export: "Download my facts",
    import: "Load a facts file",
    imported: (added: number, duplicates: number) =>
      `Added ${facts(added)}, ${duplicates} ${duplicates === 1 ? "was" : "were"} already there.`,
    unreadable: "We couldn't read that file. Use a file you exported from Plainspoke.",
  },
} as const;
