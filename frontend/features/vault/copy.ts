/** UI copy for the fact vault. Data only. Spec: specs/001-fact-vault/spec.md (US1, US3, US4, US5). */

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
  /** Under the finished post (spec 038). "On your desk" only when they are stored and there is a desk to go to. */
  keep: {
    title: (count: number) => `Keep ${count === 1 ? "this fact" : `these ${count} facts`} for next time?`,
    button: (count: number) => `Keep ${facts(count)}`,
    kept: (added: number) => `${facts(added)} kept.`,
    already: (count: number) => `You already kept ${count === 1 ? "this" : "these"}.`,
    onDesk: (count: number) => `${count === 1 ? "It's" : "They're"} on your desk for the next post.`,
    /** Before and after keeping. Not "we ask you less": the questions don't look at saved facts. */
    ready: (count: number) => `Your next post can use ${count === 1 ? "it" : "them"}.`,
    workspace: "Go to Home",
  },
  sheet: {
    title: (count: number) => `Your facts (${count})`,
    questionLabel: "You were asked:",
    edit: "Edit",
    delete: "Remove",
    save: "Save",
    cancel: "Cancel",
    editLabel: (question: string) => `Your answer to: ${question}`,
    editButtonLabel: (text: string) => `Edit fact: ${text}`,
    deleteButtonLabel: (text: string) => `Remove fact: ${text}`,
    problems: {
      empty: "A fact can't be empty. Use Remove instead.",
      tooLong: (max: number) => `Keep it under ${max} characters.`,
      missing: "This fact was already removed.",
    },
    notStored: "Changed for this visit only: this browser won't let us store it.",
  },
  /** The Facts page (spec 039). */
  page: {
    title: "What we know about your work.",
    note: "Every line comes from you. Edit or remove any of them.",
    empty: "Nothing saved yet. Start with one thing from your week.",
    /** The label over the field, and the question the new fact is kept with. */
    ask: "What happened?",
    placeholder: "Closed the books in 4 days, down from 9.",
    add: "Add a fact",
    save: "Save this fact",
    cancel: "Cancel",
    nothing: "Write one line first.",
    saved: "Saved. You can use it in your next post.",
    already: "You already saved this one.",
    confirmRemove: "Yes, remove it",
    keep: "Keep it",
    fileTitle: "Your copy",
  },
  file: {
    export: "Download my facts",
    import: "Load a facts file",
    imported: (added: number, duplicates: number) =>
      `Added ${facts(added)}, ${duplicates} ${duplicates === 1 ? "was" : "were"} already there.`,
    unreadable: "We couldn't read that file. Use a file you exported from Plainspoke.",
  },
  // Shown only after a save or import that went over the free limit (spec 001 US5, ADR-006). No code box.
  limit: {
    notSaved: (count: number, max: number) =>
      `${count} ${count === 1 ? "answer wasn't" : "answers weren't"} saved. Free keeps ${max} facts.`,
    notImported: (count: number, max: number) =>
      `${count} ${count === 1 ? "fact wasn't" : "facts weren't"} added. Free keeps ${max} facts.`,
    link: "Keep every fact with Pro",
    codeNote: "Already have a code? Use it on your next rewrite, then save again.",
  },
} as const;
