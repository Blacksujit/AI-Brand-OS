import { isStartId } from "@/lib/start/start";
import type { FlowRewrite, FlowState, FlowStep, RewriteGiven } from "./types";

/**
 * Keeps the flow's work in the tab (spec 007 FR-005, plan ADR-003): "your answers are still here" must hold
 * after a reload and after the trip to Google sign-in (spec 035). The store is passed in (sessionStorage in the browser), so this
 * runs and is tested without one. Best effort: storage that is full, off or tampered with never breaks the page; the
 * flow then starts at Home, which is what happened before this existed.
 */

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const FLOW_STORAGE_KEY = "plainspoke.flow";
/** Bump when the saved shape changes; an older copy is then dropped, not misread. */
const FLOW_STORAGE_VERSION = 1;
/** Far above a real flow (a 3,000 character post, three answers, one rewrite); stops a runaway write. */
export const FLOW_STORAGE_MAX_CHARS = 200_000;

/** What a reload brings back. Not the Pro code (localStorage has it), nor busy, error or the Pro panel. */
export type SavedFlow = Pick<
  FlowState,
  "post" | "roastedPost" | "roast" | "questions" | "answers" | "rewrite" | "step" | "questionIndex" | "signIn" | "markOnLoad"
>;

const STEPS: readonly FlowStep[] = ["home", "draft", "marked", "question", "post", "after"];

function isEmpty(state: FlowState): boolean {
  return state.step === "home" && state.post === "" && state.roast === null && state.questions === null;
}

/** `key` is the active person's copy of FLOW_STORAGE_KEY (spec 033). */
export function saveFlow(store: KeyValueStore, state: FlowState, key: string = FLOW_STORAGE_KEY): void {
  try {
    if (isEmpty(state)) {
      store.removeItem(key);
      return;
    }
    const saved: SavedFlow & { version: number } = {
      version: FLOW_STORAGE_VERSION,
      post: state.post,
      roastedPost: state.roastedPost,
      roast: state.roast,
      questions: state.questions,
      answers: state.answers,
      rewrite: state.rewrite,
      step: state.step,
      questionIndex: state.questionIndex,
      signIn: state.signIn,
      markOnLoad: state.markOnLoad,
    };
    const raw = JSON.stringify(saved);
    if (raw.length > FLOW_STORAGE_MAX_CHARS) {
      store.removeItem(key);
      return;
    }
    store.setItem(key, raw);
  } catch {
    // Private mode or a full store: the tab still works, it just won't survive a reload.
  }
}

export function restoreFlow(store: KeyValueStore, key: string = FLOW_STORAGE_KEY): SavedFlow | null {
  try {
    const raw = store.getItem(key);
    if (raw === null || raw.length > FLOW_STORAGE_MAX_CHARS) return null;
    return parseSaved(JSON.parse(raw));
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === "string");
}

function isQuestions(value: unknown): value is SavedFlow["questions"] {
  if (value === null) return true;
  return (
    isRecord(value) &&
    typeof value.fallback === "boolean" &&
    (value.start === undefined || isStartId(value.start)) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isRecord(item) && typeof item.id === "string" && typeof item.quote === "string" && typeof item.ask === "string",
    )
  );
}

function isRoast(value: unknown): value is SavedFlow["roast"] {
  return value === null || (isRecord(value) && typeof value.scored === "boolean");
}

function isRewrite(value: unknown): value is SavedFlow["rewrite"] {
  if (value === null) return true;
  if (!isRecord(value) || typeof value.text !== "string" || typeof value.paid !== "boolean") return false;
  const result = value.result;
  return (
    isRecord(result) &&
    typeof result.post === "string" &&
    ["unsupported", "sentences", "names", "versions", "locked"].every((key) => Array.isArray(result[key]))
  );
}

function hasStrings(value: unknown, keys: readonly string[]): boolean {
  return isRecord(value) && keys.every((key) => typeof value[key] === "string");
}

function isGiven(value: unknown): value is RewriteGiven {
  return (
    isRecord(value) &&
    Array.isArray(value.answers) &&
    value.answers.every((item) => hasStrings(item, ["id", "quote", "ask", "answer"])) &&
    Array.isArray(value.facts) &&
    value.facts.every((item) => hasStrings(item, ["id", "text", "question", "givenAt"]))
  );
}

/** The post is worth more than what was sent with it: a missing or damaged `given` is dropped, never the post. */
function withSoundGiven(rewrite: FlowRewrite | null): FlowRewrite | null {
  if (!rewrite || isGiven(rewrite.given)) return rewrite;
  const { result, text, paid } = rewrite;
  return { result, text, paid };
}

function parseSaved(value: unknown): SavedFlow | null {
  if (!isRecord(value) || value.version !== FLOW_STORAGE_VERSION) return null;
  const { post, roastedPost, roast, questions, answers, rewrite, step, questionIndex } = value;
  if (typeof step !== "string" || !STEPS.includes(step as FlowStep)) return null;
  if (typeof post !== "string" || typeof roastedPost !== "string") return null;
  if (typeof questionIndex !== "number" || !Number.isInteger(questionIndex)) return null;
  if (!isStringRecord(answers) || !isRoast(roast) || !isQuestions(questions) || !isRewrite(rewrite)) return null;
  // Added after version 1 shipped (spec 038): work saved without it is still good, so the version stays.
  const signIn = value.signIn === true;
  const markOnLoad = value.markOnLoad === true;
  return {
    post,
    roastedPost,
    roast,
    questions,
    answers,
    rewrite: withSoundGiven(rewrite),
    step: step as FlowStep,
    questionIndex,
    signIn,
    markOnLoad,
  };
}
