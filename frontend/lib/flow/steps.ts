import type { FlowState, FlowStep } from "./types";

/** Pure rules for which step can show (spec 007 plan ADR-001, ADR-004). */

export interface StepPosition {
  step: FlowStep;
  questionIndex: number;
}

/**
 * The nearest step at or before `wanted` whose data is there, so a stale Back entry (after a reset or a new roast)
 * never opens an empty screen. The question index is clamped to the questions there are; other steps keep the current
 * index, so Back from the post returns to the question the visitor left.
 */
export function reachableStep(state: FlowState, wanted: FlowStep, questionIndex = state.questionIndex): StepPosition {
  const count = state.questions?.items.length ?? 0;
  const stay = (step: FlowStep): StepPosition => ({ step, questionIndex: state.questionIndex });

  if (wanted === "post" && state.rewrite) return stay("post");
  if ((wanted === "post" || wanted === "question") && count > 0) {
    const index = wanted === "question" ? questionIndex : state.questionIndex;
    return { step: "question", questionIndex: Math.min(Math.max(0, Math.trunc(index) || 0), count - 1) };
  }
  if (wanted !== "home" && wanted !== "draft" && state.roast) return stay("marked");
  return stay(wanted === "home" ? "home" : "draft");
}

/** The server refuses a rewrite with no answer at all, which is what keeps the post true. */
export function canWriteNow(state: FlowState): boolean {
  if (!state.questions) return false;
  return state.questions.items.some((question) => (state.answers[question.id] ?? "").trim() !== "");
}
