/** UI copy for choosing who a post is for. Data only. Spec: specs/033-client-workspaces/spec.md. */
import type { AddPersonProblem } from "@/lib/people/people";

export const PEOPLE_COPY = {
  author: "Me",
  label: "Writing for",
  hint: "Each person has their own facts, voice and drafts. Nothing is shared between them.",
  add: "Add a person",
  nameLabel: "Their name",
  namePlaceholder: "Asha Rao",
  addButton: "Add",
  cancel: "Cancel",
  remove: (name: string) => `Remove ${name}`,
  confirmRemove: (name: string) => `Remove ${name}? Their facts, voice and drafts on this browser are deleted.`,
  confirmButton: "Yes, remove",
  problems: {
    empty: "Type a name.",
    tooLong: (max: number) => `Keep the name under ${max} characters.`,
    taken: "That name is already in your list.",
    full: (max: number) => `You can keep up to ${max} people. Remove one first.`,
    notStored: "This browser won't let us store the list. Try again outside private mode.",
  } satisfies Record<AddPersonProblem | "notStored", string | ((max: number) => string)>,
} as const;
