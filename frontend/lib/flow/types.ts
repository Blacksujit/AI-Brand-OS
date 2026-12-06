import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";

/** Which request is in flight; one at a time. */
export type FlowBusy = "roast" | "questions" | "rewrite" | null;

/**
 * Where the visitor is in the red-pen flow (spec 05 §6). Derived from FlowState by `phaseOf`, never stored,
 * so it cannot drift from the data. `paywall` and `error` are overlays on top of a phase, not phases.
 */
export type FlowPhase = "idle" | "marked" | "questions_ready" | "answering" | "rewriting" | "done";

export interface FlowQuestions {
  items: FixQuestion[];
  /** True when the server used templated questions because the model was unavailable. */
  fallback: boolean;
}

export interface FlowRewrite {
  result: FixRewriteResponse;
  /** The editable copy of `result.post`. */
  text: string;
  /** Whether a Pro code was used, so channel versions are unlocked. */
  paid: boolean;
}

export interface FlowState {
  /** The textarea contents. */
  post: string;
  /** The post the current roast, questions and rewrite belong to. */
  roastedPost: string;
  roast: RoastResponse | null;
  questions: FlowQuestions | null;
  answers: Record<string, string>;
  rewrite: FlowRewrite | null;
  paywall: boolean;
  /** The last code the server accepted (or the stored one); a rejected code never becomes it. */
  accessCode: string;
  /** A code the server just rejected, kept in the field so a typo can be corrected. */
  rejectedCode: string;
  busy: FlowBusy;
  error: string | null;
}

export type FlowAction =
  | { type: "edit"; post: string }
  | { type: "codeLoaded"; code: string }
  /** `post` is given when an example chip both fills the textarea and roasts it. */
  | { type: "roastStarted"; post?: string }
  | { type: "roastSucceeded"; roast: RoastResponse; post: string }
  | { type: "roastFailed"; message: string }
  /** The gate refused the paste as not a post (422): the previous result belongs to other text, so it goes. */
  | { type: "roastRefused"; message: string }
  | { type: "questionsStarted" }
  | { type: "questionsSucceeded"; items: FixQuestion[]; fallback: boolean }
  | { type: "questionsFailed"; message: string }
  | { type: "answer"; id: string; answer: string }
  | { type: "rewriteStarted" }
  /** `code` is the code sent with the request, or "" for a free rewrite. */
  | { type: "rewriteSucceeded"; result: FixRewriteResponse; code: string }
  | { type: "rewriteFailed"; message: string; status: number; code: string }
  | { type: "editRewrite"; text: string }
  | { type: "reset" };
