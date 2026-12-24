import { startWordsMissing } from "@/lib/start/start";
import type { StartId } from "@/lib/prompts/start";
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

  if ((wanted === "post" || wanted === "after") && state.rewrite) return stay(wanted);
  if ((wanted === "post" || wanted === "after" || wanted === "question") && count > 0) {
    const index = wanted === "question" ? questionIndex : state.questionIndex;
    return { step: "question", questionIndex: Math.min(Math.max(0, Math.trunc(index) || 0), count - 1) };
  }
  if (wanted !== "home" && wanted !== "draft" && state.roast) return stay("marked");
  return stay(wanted === "home" ? "home" : "draft");
}

/** What picking this card would throw away, so the screen can ask first. A typed draft and other cards' answers are kept. */
export function lostByStarting(state: FlowState, start: StartId): "post" | "answers" | null {
  if (state.questions?.start === start) return null;
  if (state.rewrite) return "post";
  const answered = Object.values(state.answers).some((answer) => answer.trim() !== "");
  return answered && !state.questions?.start ? "answers" : null;
}

function answersOnScreen(state: FlowState): string[] {
  return (state.questions?.items ?? []).map((question) => (state.answers[question.id] ?? "").trim());
}

/** Words still needed before a card's answers can become a post; 0 when there is a draft. */
export function wordsToGo(state: FlowState): number {
  return state.questions?.start ? startWordsMissing(answersOnScreen(state)) : 0;
}

/** The server refuses a rewrite with no answer at all, or a card's answers with too few words: that keeps the post true. */
export function canWriteNow(state: FlowState): boolean {
  return answersOnScreen(state).some((answer) => answer !== "") && wordsToGo(state) === 0;
}
