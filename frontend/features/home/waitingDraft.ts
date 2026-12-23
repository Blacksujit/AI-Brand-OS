import { firstLine } from "@/features/home/copy";
import { readKeptDraft } from "@/lib/flow/keptDraft";
import { restoreFlow, type KeyValueStore } from "@/lib/flow/persist";

export interface WaitingDraft {
  start: string;
  /** Null when the questions haven't started. */
  questions: number | null;
  href: "/try" | "/write";
}

/** Work left halfway in this tab. The editor's comes first: it is further along, and starting from the desk would replace it. */
export function waitingDraft(store: KeyValueStore | null, flowKey: string, deskKey: string): WaitingDraft | null {
  const flow = store && restoreFlow(store, flowKey);
  if (flow && flow.post.trim() !== "" && (flow.step === "draft" || flow.step === "marked" || flow.step === "question")) {
    const left = flow.step === "question" && flow.questions ? flow.questions.items.length - flow.questionIndex : 0;
    return { start: firstLine(flow.post), questions: left > 0 ? left : null, href: "/try" };
  }
  const desk = readKeptDraft(store, deskKey);
  return desk.trim() === "" ? null : { start: firstLine(desk), questions: null, href: "/write" };
}
