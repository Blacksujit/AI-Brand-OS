import { firstLine } from "@/features/home/copy";
import { readKeptDraft } from "@/lib/flow/keptDraft";
import { restoreFlow, type KeyValueStore, type SavedFlow } from "@/lib/flow/persist";

export interface WaitingDraft {
  start: string;
  /** Null when the questions haven't started. */
  questions: number | null;
  href: "/try" | "/write";
}

function halfDone(store: KeyValueStore | null, flowKey: string): SavedFlow | null {
  const flow = store && restoreFlow(store, flowKey);
  const open = flow && (flow.step === "draft" || flow.step === "marked" || flow.step === "question");
  return open && flow.post.trim() !== "" ? flow : null;
}

/** The first line of the half-done post that starting with `text` would replace; null when nothing would be lost. */
export function replacedBy(store: KeyValueStore | null, flowKey: string, text: string): string | null {
  const flow = halfDone(store, flowKey);
  if (!flow) return null;
  const answered = Object.values(flow.answers).some((answer) => answer.trim() !== "");
  return answered || flow.post.trim() !== text.trim() ? firstLine(flow.post) : null;
}

/** Work left halfway in this tab. The editor's comes first: it is further along. */
export function waitingDraft(store: KeyValueStore | null, flowKey: string, deskKey: string): WaitingDraft | null {
  const flow = halfDone(store, flowKey);
  if (flow) {
    const left = flow.step === "question" && flow.questions ? flow.questions.items.length - flow.questionIndex : 0;
    return { start: firstLine(flow.post), questions: left > 0 ? left : null, href: "/try" };
  }
  const desk = readKeptDraft(store, deskKey);
  return desk.trim() === "" ? null : { start: firstLine(desk), questions: null, href: "/write" };
}
