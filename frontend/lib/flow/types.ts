import type { RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";

/** Which request is in flight; one at a time. */
export type FlowBusy = "roast" | "questions" | "rewrite" | null;

/**
 * Where the visitor is in the red-pen flow (spec 05 §6). Derived from FlowState by `phaseOf`, never stored,
 * so it cannot drift from the data. `paywall` and `error` are overlays on top of a phase, not phases.
 */
export type FlowPhase = "idle" | "marked" | "questions_ready" | "answering" | "rewriting" | "done";

/**
 * Where the Pro panel is open (spec 005 ADR-002): under the questions, for a rewrite that needs Pro, or under the
 * locked X and Threads versions. One value, so there are never two panels.
 */
export type PaywallPlace = "fixes" | "channels";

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
  /** The box holds something the visitor said: they correct it and have it written, without a roast (spec 006 ADR-003). */
  spoken: boolean;
  /** The transcript whose questions are on their way. Not `busy`: the post can be written without them (ADR-009). */
  askingAbout: string | null;
  /** The post the current roast, questions and rewrite belong to. For a spoken post, the text last sent to be written. */
  roastedPost: string;
  roast: RoastResponse | null;
  questions: FlowQuestions | null;
  answers: Record<string, string>;
  rewrite: FlowRewrite | null;
  paywall: PaywallPlace | null;
  /** The last code the server accepted (or the stored one); a rejected code never becomes it. */
  accessCode: string;
  /** A code the server just rejected, kept in the field so a typo can be corrected. */
  rejectedCode: string;
  /** Why the saved code didn't count and the rewrite was a free one (spec 03 F5b, F5c). */
  codeNotice: string | null;
  busy: FlowBusy;
  error: string | null;
}

export type FlowAction =
  | { type: "edit"; post: string }
  | { type: "codeLoaded"; code: string }
  /** A recording came back as text; its questions are asked for right away. */
  | { type: "transcribed"; text: string }
  /** `post` is given when an example chip both fills the textarea and roasts it. */
  | { type: "roastStarted"; post?: string }
  | { type: "roastSucceeded"; roast: RoastResponse; post: string }
  | { type: "roastFailed"; message: string }
  /** The gate refused the paste as not a post (422): the previous result belongs to other text, so it goes. */
  | { type: "roastRefused"; message: string }
  | { type: "questionsStarted" }
  | { type: "questionsSucceeded"; items: FixQuestion[]; fallback: boolean }
  | { type: "questionsFailed"; message: string }
  /** `about` is the transcript they were asked for; a reply for an older one is ignored. */
  | { type: "spokenQuestionsSucceeded"; about: string; items: FixQuestion[]; fallback: boolean }
  /** `message` is why the text was refused, or null when only the questions are missing. */
  | { type: "spokenQuestionsFailed"; about: string; message: string | null }
  | { type: "answer"; id: string; answer: string }
  /** A recorded answer came back as text. */
  | { type: "answerSpoken"; id: string; text: string }
  | { type: "rewriteStarted" }
  /** The server refused the saved code, so the rewrite in flight is a free one. */
  | { type: "savedCodeDropped"; notice: string }
  /** The saved code has no fixes left, so the rewrite in flight is a free one; the code itself is still good. */
  | { type: "savedCodeUsedUp"; notice: string }
  /** `code` is the code sent with the request, or "" for a free rewrite. */
  | { type: "rewriteSucceeded"; result: FixRewriteResponse; code: string }
  /** `from`: where the visitor asked for the rewrite, so the panel and the error show there. */
  | { type: "rewriteFailed"; message: string; status: number; code: string; from: PaywallPlace }
  /** The visitor tapped a channel version that needs Pro. */
  | { type: "lockedTapped" }
  | { type: "editRewrite"; text: string }
  | { type: "reset" };
