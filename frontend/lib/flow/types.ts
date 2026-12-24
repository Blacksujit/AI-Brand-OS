import type { RoastResponse } from "@/lib/roast/schema";
import type { FixAnswer, FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import type { Fact } from "@/lib/vault/vault";
import type { SavedFlow } from "@/lib/flow/persist";
import type { StartId } from "@/lib/prompts/start";

/** Which request is in flight; one at a time. */
export type FlowBusy = "roast" | "questions" | "rewrite" | null;

/**
 * Where the visitor is in the red-pen flow (spec 05 §6). Derived from FlowState by `phaseOf`, never stored,
 * so it cannot drift from the data. `paywall` and `error` are overlays on top of a phase, not phases.
 */
export type FlowPhase = "idle" | "marked" | "questions_ready" | "answering" | "rewriting" | "done";

/**
 * The screen the visitor is on (spec 007 plan ADR-001): one step per screen. Stored, unlike the phase, because Back can
 * return to an earlier step while its data stays. Waits, the limit screen and the failed screen are drawn over a step.
 */
export type FlowStep = "home" | "draft" | "marked" | "question" | "post" | "after";

/**
 * Where the Pro panel is open (spec 005 ADR-002): under the questions, for a rewrite that needs Pro, or under the
 * locked X and Threads versions. One value, so there are never two panels.
 */
export type PaywallPlace = "fixes" | "channels";

export interface FlowQuestions {
  items: FixQuestion[];
  /** True when the server used templated questions because the model was unavailable. */
  fallback: boolean;
  /** The card these came from, when there is no draft (spec 039). */
  start?: StartId;
}

/** What was sent with a rewrite, in request order: the sources of its lines point into these lists. */
export interface RewriteGiven {
  answers: FixAnswer[];
  facts: Fact[];
}

export interface FlowRewrite {
  result: FixRewriteResponse;
  /** The editable copy of `result.post`. */
  text: string;
  /** Whether a Pro code was used, so channel versions are unlocked. */
  paid: boolean;
  /** Missing on a post saved in the tab before spec 038 kept it. */
  given?: RewriteGiven;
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
  paywall: PaywallPlace | null;
  /** The last code the server accepted (or the stored one); a rejected code never becomes it. */
  accessCode: string;
  /** A code the server just rejected, kept in the field so a typo can be corrected. */
  rejectedCode: string;
  /** Why the saved code didn't count and the rewrite was a free one (spec 03 F5b, F5c). */
  codeNotice: string | null;
  busy: FlowBusy;
  error: string | null;
  /** The server refused a free rewrite until the visitor signs in with Google (401, spec 035 D1). */
  signIn: boolean;
  /** Marking didn't happen (server or network), so the draft was never judged. A refused paste is not this. */
  markFailed: boolean;
  /** The draft came from /home, where "Mark my draft" was already pressed: mark it once on arrival (spec 038). */
  markOnLoad: boolean;
  step: FlowStep;
  /** The question on screen, from 0; kept when leaving the questions so Back returns to it. */
  questionIndex: number;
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
  /** A start card was picked: its questions, and no draft. */
  | { type: "started"; start: StartId }
  | { type: "questionsStarted" }
  | { type: "questionsSucceeded"; items: FixQuestion[]; fallback: boolean }
  | { type: "questionsFailed"; message: string }
  | { type: "answer"; id: string; answer: string }
  | { type: "rewriteStarted" }
  /** The server refused the saved code, so the rewrite in flight is a free one. */
  | { type: "savedCodeDropped"; notice: string }
  /** The saved code has no fixes left, so the rewrite in flight is a free one; the code itself is still good. */
  | { type: "savedCodeUsedUp"; notice: string }
  /** `code` is the code sent with the request, or "" for a free rewrite. */
  | { type: "rewriteSucceeded"; result: FixRewriteResponse; code: string; given?: RewriteGiven }
  /** `from`: where the visitor asked for the rewrite, so the panel and the error show there. */
  | { type: "rewriteFailed"; message: string; status: number; code: string; from: PaywallPlace }
  /** The visitor tapped a channel version that needs Pro. */
  | { type: "lockedTapped" }
  | { type: "editRewrite"; text: string }
  /** Back, Forward or a link; clamped to a step whose data is there (`reachableStep`). */
  | { type: "goTo"; step: FlowStep; questionIndex?: number }
  /** Next question; stays on the last one. */
  | { type: "next" }
  /** Sends the current question's answer empty and moves on. */
  | { type: "skip" }
  /** The tab's saved work, read back after a reload (plan ADR-003). */
  | { type: "restored"; saved: SavedFlow }
  | { type: "reset" };
