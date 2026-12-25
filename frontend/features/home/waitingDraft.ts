import { firstLine } from "@/features/home/copy";
import { readKeptDraft } from "@/lib/flow/keptDraft";
import { restoreFlow, type KeyValueStore, type SavedFlow } from "@/lib/flow/persist";

export interface WaitingDraft {
  start: string;
  /** Null when the questions haven't started. */
  questions: number | null;
  href: "/try" | "/write";
}

interface HalfDone {
  flow: SavedFlow;
  /** What names it: the draft, or a start card's first answer. */
  text: string;
}

function firstAnswer({ questions, answers }: SavedFlow): string {
  return questions?.items.map(({ id }) => (answers[id] ?? "").trim()).find((answer) => answer !== "") ?? "";
}

function halfDone(store: KeyValueStore | null, flowKey: string): HalfDone | null {
  const flow = store && restoreFlow(store, flowKey);
  if (!flow || flow.step === "post" || flow.step === "after") return null;
  // Back from a finished post: the text left in the box is already a post.
  if (flow.step === "home" && flow.rewrite) return null;
  const text = (flow.questions?.start && firstAnswer(flow)) || flow.post.trim();
  return text === "" ? null : { flow, text };
}

/** The first line of the half-done post that starting with `text` would replace; null when nothing would be lost. */
export function replacedBy(store: KeyValueStore | null, flowKey: string, text: string): string | null {
  const half = halfDone(store, flowKey);
  if (!half) return null;
  const { flow } = half;
  const answered = Object.values(flow.answers).some((answer) => answer.trim() !== "");
  return answered || flow.post.trim() !== text.trim() ? firstLine(half.text) : null;
}

/** Work left halfway in this tab. The editor's comes first: it is further along. */
export function waitingDraft(store: KeyValueStore | null, flowKey: string, deskKey: string): WaitingDraft | null {
  const half = halfDone(store, flowKey);
  if (half) {
    const { flow } = half;
    const left = flow.step === "question" && flow.questions ? flow.questions.items.length - flow.questionIndex : 0;
    return { start: firstLine(half.text), questions: left > 0 ? left : null, href: "/try" };
  }
  const desk = readKeptDraft(store, deskKey);
  return desk.trim() === "" ? null : { start: firstLine(desk), questions: null, href: "/write" };
}

/**
 * Whether /home is the first-visit paste box. Not when a draft waits in the editor: a visitor who marks one on /try and
 * then signs in from the header has no posts or facts yet, and an empty box reads as "your draft is gone".
 */
export function startsWithPasteBox(posts: number, facts: number, waiting: WaitingDraft | null): boolean {
  return posts === 0 && facts === 0 && waiting?.href !== "/try";
}
