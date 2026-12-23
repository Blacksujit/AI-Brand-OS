/** What the bird does over the first draft box (spec 038 T14): invites a draft, marks a pasted one, or stands aside while someone types. */
export interface DraftScene {
  /** Goes up with every new scene, so the same scene can play again. */
  id: number;
  kind: "empty" | "marks" | "still";
  text: string;
  /** Marked phrases in `text`. */
  marks: number;
}

export const FIRST_DRAFT_SCENE: DraftScene = { id: 0, kind: "empty", text: "", marks: 0 };

/** This much new text in one go was pasted or filled in, not typed. */
const PASTED_FROM = 20;

/** How much of `after` is new, when one stretch of `before` was replaced. */
function insertedLength(before: string, after: string): number {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let end = 0;
  while (end < shorter - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
  return after.length - start - end;
}

function kindOf(before: string, after: string, marks: number): DraftScene["kind"] {
  if (after === "") return "empty";
  return marks > 0 && insertedLength(before, after) >= PASTED_FROM ? "marks" : "still";
}

/** The scene for the text now in the box. Typing never starts a new one: nobody is interrupted on every letter. */
export function nextDraftScene(shown: DraftScene, text: string, marks: number): DraftScene {
  if (text === shown.text) return shown;
  const kind = kindOf(shown.text, text, marks);
  const goesOn = kind === "still" && shown.kind === "still";
  return { id: goesOn ? shown.id : shown.id + 1, kind, text, marks };
}
