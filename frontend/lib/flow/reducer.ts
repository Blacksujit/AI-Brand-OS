import { FIX_ANSWER_MAX } from "@/lib/fix/schema";
import type { FlowAction, FlowPhase, FlowState } from "./types";

/** Pure state machine for the homepage red-pen flow (spec 05 §6). Side effects (fetch, scroll, storage) stay in the component. */

export const INITIAL_FLOW_STATE: FlowState = {
  post: "",
  spoken: false,
  roastedPost: "",
  roast: null,
  questions: null,
  answers: {},
  rewrite: null,
  paywall: null,
  accessCode: "",
  rejectedCode: "",
  codeNotice: null,
  busy: null,
  error: null,
};

/** The fix-related fields a new roast, a confirmed transcript or a reset throws away. */
const CLEARED_FIX = {
  questions: null,
  answers: {},
  rewrite: null,
  paywall: null,
  rejectedCode: "",
} satisfies Partial<FlowState>;

/** 402: out of free fixes. 400 with a code: the code is wrong, so the code field must show again. */
export function opensPaywall(status: number, code: string): boolean {
  return status === 402 || (status === 400 && code !== "");
}

export function phaseOf(state: FlowState): FlowPhase {
  if (state.busy === "rewrite") return "rewriting";
  if (state.rewrite) return "done";
  if (state.questions) {
    const answered = Object.values(state.answers).some((answer) => answer.trim() !== "");
    return answered ? "answering" : "questions_ready";
  }
  return state.roast ? "marked" : "idle";
}

/**
 * Whether the questions and rewrite on screen are about something the visitor said. Only a transcript gets questions
 * without a roast, so this holds whatever is in the box by now.
 */
export function isSpokenPost(state: Pick<FlowState, "questions" | "roast">): boolean {
  return state.questions !== null && state.roast === null;
}

/** An answer the server would refuse. Typing can't make one, talking can (spec 006 T014). */
export function isLongAnswer(answer: string): boolean {
  return answer.trim().length > FIX_ANSWER_MAX;
}

export function hasLongAnswer(answers: FlowState["answers"]): boolean {
  return Object.values(answers).some(isLongAnswer);
}

/** What was typed stays, with the spoken text after it on the same line. */
function addSpoken(typed: string, text: string): string {
  return [typed.trim(), text.trim().replace(/\s+/g, " ")].filter(Boolean).join(" ");
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case "edit":
      // An emptied box is a fresh start: what is typed next is the visitor's own post.
      return { ...state, post: action.post, spoken: state.spoken && action.post.trim() !== "" };
    case "codeLoaded":
      return { ...state, accessCode: action.code };
    case "transcribed":
      return { ...INITIAL_FLOW_STATE, accessCode: state.accessCode, busy: state.busy, post: action.text, spoken: true };
    case "roastStarted":
      return {
        ...state,
        post: action.post ?? state.post,
        spoken: false,
        paywall: null,
        rejectedCode: "",
        codeNotice: null,
        busy: "roast",
        error: null,
      };
    case "roastSucceeded":
      return { ...state, ...CLEARED_FIX, roast: action.roast, roastedPost: action.post, busy: null };
    case "questionsStarted":
      return { ...state, busy: "questions", error: null };
    case "questionsSucceeded":
      return {
        ...state,
        ...(action.post === undefined ? {} : { ...CLEARED_FIX, codeNotice: null, roast: null, roastedPost: action.post }),
        questions: { items: action.items, fallback: action.fallback },
        answers: {},
        busy: null,
      };
    case "roastRefused":
      return { ...state, ...CLEARED_FIX, roast: null, roastedPost: "", busy: null, error: action.message };
    case "roastFailed":
    case "questionsFailed":
      return { ...state, busy: null, error: action.message };
    case "answer":
      return { ...state, answers: { ...state.answers, [action.id]: action.answer } };
    case "answerSpoken":
      return {
        ...state,
        answers: { ...state.answers, [action.id]: addSpoken(state.answers[action.id] ?? "", action.text) },
      };
    case "rewriteStarted":
      return { ...state, codeNotice: null, busy: "rewrite", error: null };
    case "savedCodeDropped":
      return { ...state, accessCode: "", codeNotice: action.notice };
    case "savedCodeUsedUp":
      return { ...state, codeNotice: action.notice };
    case "rewriteSucceeded":
      return {
        ...state,
        accessCode: action.code || state.accessCode,
        rejectedCode: "",
        paywall: null,
        rewrite: { result: action.result, text: action.result.post, paid: action.code !== "" },
        busy: null,
      };
    case "rewriteFailed": {
      const failed = { ...state, busy: null, error: action.message };
      if (opensPaywall(action.status, action.code)) {
        return { ...failed, paywall: action.from, rejectedCode: action.status === 400 ? action.code : "" };
      }
      return { ...failed, paywall: state.paywall === action.from ? action.from : null };
    }
    case "lockedTapped":
      return state.rewrite?.result.locked.length ? { ...state, paywall: "channels", error: null } : state;
    case "editRewrite":
      return state.rewrite ? { ...state, rewrite: { ...state.rewrite, text: action.text } } : state;
    case "reset":
      // An in-flight request keeps its busy state; its result still lands when it returns.
      return { ...INITIAL_FLOW_STATE, accessCode: state.accessCode, busy: state.busy };
  }
}
