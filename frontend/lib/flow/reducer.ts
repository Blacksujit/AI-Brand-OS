import { reachableStep } from "@/lib/flow/steps";
import { startQuestions } from "@/lib/start/start";
import type { FlowAction, FlowPhase, FlowState } from "./types";

/** Pure state machine for the homepage red-pen flow (spec 05 §6). Side effects (fetch, scroll, storage) stay in the component. */

export const INITIAL_FLOW_STATE: FlowState = {
  post: "",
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
  signIn: false,
  markFailed: false,
  markOnLoad: false,
  step: "home",
  questionIndex: 0,
};

/** The fix-related fields a new roast or a reset throws away. */
const CLEARED_FIX = {
  questions: null,
  answers: {},
  rewrite: null,
  paywall: null,
  rejectedCode: "",
  signIn: false,
  questionIndex: 0,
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

function lastIndexCapped(state: FlowState, index: number): number {
  return Math.min(index, Math.max(0, (state.questions?.items.length ?? 1) - 1));
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case "edit":
      return { ...state, post: action.post };
    case "codeLoaded":
      return { ...state, accessCode: action.code };
    case "roastStarted":
      return {
        ...state,
        post: action.post ?? state.post,
        paywall: null,
        rejectedCode: "",
        codeNotice: null,
        busy: "roast",
        error: null,
        signIn: false,
        markFailed: false,
        markOnLoad: false,
      };
    case "roastSucceeded":
      return { ...state, ...CLEARED_FIX, roast: action.roast, roastedPost: action.post, busy: null, step: "marked" };
    case "started":
      // The card already open: its answers, and a post written from them, are still good.
      if (state.questions?.start === action.start) {
        return { ...state, paywall: null, rejectedCode: "", codeNotice: null, error: null, signIn: false, markFailed: false, step: "question", questionIndex: 0 };
      }
      return {
        ...state,
        ...CLEARED_FIX,
        // Ids are unique per card, so looking at another card loses nothing. A typed draft stays in `post`.
        answers: state.questions?.start && !state.rewrite ? state.answers : {},
        roast: null,
        roastedPost: "",
        questions: { items: startQuestions(action.start), fallback: false, start: action.start },
        codeNotice: null,
        error: null,
        markFailed: false,
        step: "question",
      };
    case "questionsStarted":
      return { ...state, busy: "questions", error: null };
    case "questionsSucceeded":
      return {
        ...state,
        questions: { items: action.items, fallback: action.fallback },
        answers: {},
        busy: null,
        step: "question",
        questionIndex: 0,
      };
    case "roastRefused":
      return { ...state, ...CLEARED_FIX, roast: null, roastedPost: "", busy: null, error: action.message, step: "draft" };
    case "roastFailed":
      return { ...state, busy: null, error: action.message, markFailed: true };
    case "questionsFailed":
      return { ...state, busy: null, error: action.message };
    case "answer":
      return { ...state, answers: { ...state.answers, [action.id]: action.answer } };
    case "rewriteStarted":
      return { ...state, codeNotice: null, busy: "rewrite", error: null, signIn: false };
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
        rewrite: { result: action.result, text: action.result.post, paid: action.code !== "", ...(action.given && { given: action.given }) },
        busy: null,
        step: "post",
      };
    case "rewriteFailed": {
      const failed = { ...state, busy: null, error: action.message, signIn: action.status === 401 };
      if (opensPaywall(action.status, action.code)) {
        // Out of free posts with no code tried: the paywall itself says so, so no error line (035 S2).
        const error = action.status === 402 && action.code === "" ? null : action.message;
        return { ...failed, error, paywall: action.from, rejectedCode: action.status === 400 ? action.code : "" };
      }
      return { ...failed, paywall: state.paywall === action.from ? action.from : null };
    }
    case "lockedTapped":
      return state.rewrite?.result.locked.length ? { ...state, paywall: "channels", error: null } : state;
    case "editRewrite":
      return state.rewrite ? { ...state, rewrite: { ...state.rewrite, text: action.text } } : state;
    case "goTo":
      return { ...state, ...reachableStep(state, action.step, action.questionIndex), paywall: null, error: null, signIn: false, markFailed: false };
    case "next":
      return { ...state, questionIndex: lastIndexCapped(state, state.questionIndex + 1) };
    case "skip": {
      const current = state.questions?.items[state.questionIndex];
      if (!current) return state;
      return {
        ...state,
        answers: { ...state.answers, [current.id]: "" },
        questionIndex: lastIndexCapped(state, state.questionIndex + 1),
      };
    }
    case "restored": {
      const merged = { ...state, ...action.saved };
      return { ...merged, ...reachableStep(merged, action.saved.step, action.saved.questionIndex) };
    }
    case "reset":
      // An in-flight request keeps its busy state; its result still lands when it returns.
      return { ...INITIAL_FLOW_STATE, accessCode: state.accessCode, busy: state.busy };
  }
}
