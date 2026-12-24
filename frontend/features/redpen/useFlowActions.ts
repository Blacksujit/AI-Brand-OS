"use client";

import { useEffect, type Dispatch } from "react";
import { opensPaywall } from "@/lib/flow/reducer";
import type { FlowAction, FlowState, PaywallPlace, RewriteGiven } from "@/lib/flow/types";
import { roastPost } from "@/features/roast/api";
import { forgetAccessCode, loadAccessCode, saveAccessCode } from "@/features/offer/accessCode";
import { fetchQuestions, rewritePost } from "@/features/redpen/api";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { promptExemplars } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import type { VoiceProfileState } from "@/features/voice/useVoiceProfile";
import type { FactVaultState } from "@/features/vault/useFactVault";
import type { RecentPostsState } from "@/features/posts/useRecentPosts";
import type { FixAnswer, FixRewriteRequest, FixStartRequest } from "@/lib/fix/schema";
import { rewriteWithSavedCode, type RewriteResult as RewriteOutcome } from "@/lib/fix/savedCode";
import { selectFacts, toRewriteFacts } from "@/lib/vault/select";
import { VAULT_LIMITS, type Fact } from "@/lib/vault/vault";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";

const NOTHING_GIVEN: RewriteGiven = { answers: [], facts: [] };

/** What just appeared on the page, for a caller that scrolls to it. */
export type FlowLanding = "roast" | "questions" | "rewrite" | "paywall";

export interface FlowActionsInput {
  state: FlowState;
  dispatch: Dispatch<FlowAction>;
  vault: Pick<FactVaultState, "facts">;
  voice: Pick<VoiceProfileState, "profile">;
  /** Keeps each finished rewrite for the workspace's recent posts. */
  recent?: Pick<RecentPostsState, "add">;
  /** Called when a result or the Pro panel lands. The one-step-per-screen flow needs none: the step changes instead. */
  onLanded?: (landing: FlowLanding) => void;
}

export interface FlowActions {
  /** `fillInput` when an example both fills the textarea and is roasted. */
  runRoast(text: string, fillInput?: boolean): Promise<void>;
  runQuestions(): Promise<void>;
  /** `typed` is a code just entered in the Pro panel, and where; without it the saved code is used. */
  runRewrite(typed?: { code: string; at: PaywallPlace }): Promise<void>;
  tapLocked(): void;
  /** The answers sent with the latest successful rewrite: the ones the save prompt keeps. */
  rewriteAnswers: FixAnswer[];
  /** The facts sent with the last rewrite, in request order: fact chips read their date from here. */
  rewriteFacts: Fact[];
}

/**
 * The flow's three requests (roast, questions, rewrite) and the saved Pro code. Moved out of the old RedPenFlow unchanged
 * (spec 007 T009), so the old page and the step screens send exactly the same requests.
 */
export function useFlowActions({ state, dispatch, vault, voice, recent, onLanded }: FlowActionsInput): FlowActions {
  const { roastedPost, questions, answers, accessCode } = state;
  // Kept with the post in the flow, so a reload brings back both.
  const { answers: rewriteAnswers, facts: rewriteFacts } = state.rewrite?.given ?? NOTHING_GIVEN;

  useEffect(() => {
    dispatch({ type: "codeLoaded", code: loadAccessCode() });
  }, [dispatch]);

  async function runRoast(text: string, fillInput = false): Promise<void> {
    dispatch({ type: "roastStarted", post: fillInput ? text : undefined });
    const outcome = await roastPost(text);
    if (!outcome.ok) {
      dispatch({ type: outcome.refused ? "roastRefused" : "roastFailed", message: outcome.message });
      return;
    }
    dispatch({ type: "roastSucceeded", roast: outcome.data, post: text });
    onLanded?.("roast");
  }

  async function runQuestions(): Promise<void> {
    dispatch({ type: "questionsStarted" });
    const outcome = await fetchQuestions(roastedPost);
    if (!outcome.ok) {
      dispatch({ type: "questionsFailed", message: outcome.message });
      return;
    }
    dispatch({
      type: "questionsSucceeded",
      items: outcome.data.questions,
      fallback: outcome.data.source === "fallback",
    });
    onLanded?.("questions");
  }

  /** Sends with the saved code, or without one if the server refuses it. Returns the code that counted. */
  async function sendWithSavedCode(request: FixRewriteRequest | FixStartRequest): Promise<{ outcome: RewriteOutcome; code: string }> {
    const { outcome, codeProblem } = await rewriteWithSavedCode(rewritePost, request);
    if (!codeProblem) return { outcome, code: request.accessCode ?? "" };
    // An unknown code stays saved: the mistake may be in our list of codes, and the next visit tries it again.
    if (codeProblem === "expired") forgetAccessCode();
    dispatch({
      type: codeProblem === "used_up" ? "savedCodeUsedUp" : "savedCodeDropped",
      notice: REDPEN_COPY.savedCodeNotice[codeProblem],
    });
    return { outcome, code: "" };
  }

  async function runRewrite(typed?: { code: string; at: PaywallPlace }): Promise<void> {
    if (!questions) return;
    const from = typed?.at ?? "fixes";
    dispatch({ type: "rewriteStarted" });
    const sent = questions.items.map((question) => ({ ...question, answer: (answers[question.id] ?? "").trim() }));
    const { start } = questions;
    // With no draft, the answers say what the post is about.
    const about = start ? sent.map(({ answer }) => answer).join("\n") : roastedPost;
    const chosen = selectFacts(vault.facts, about, VAULT_LIMITS.perRequest, VOICE_STOPWORDS);
    const facts = toRewriteFacts(chosen);
    const request: FixRewriteRequest | FixStartRequest = {
      ...(start ? { start, answers: sent.map(({ id, answer }) => ({ id, answer })) } : { post: roastedPost, answers: sent }),
      accessCode: (typed?.code ?? accessCode.trim()) || undefined,
      voice: voice.profile
        ? { exemplars: promptExemplars(voice.profile, DEFAULT_VOICE_METRICS), stats: voice.profile.stats }
        : undefined,
      facts: facts.length > 0 ? facts : undefined,
    };
    const { outcome, code } = typed
      ? { outcome: await rewritePost(request), code: typed.code }
      : await sendWithSavedCode(request);
    if (outcome.ok) {
      if (code) saveAccessCode(code);
      dispatch({ type: "rewriteSucceeded", result: outcome.data, code, given: { answers: sent, facts: chosen } });
      recent?.add(outcome.data);
      onLanded?.("rewrite");
      return;
    }
    dispatch({ type: "rewriteFailed", message: outcome.message, status: outcome.status, code, from });
    if (opensPaywall(outcome.status, code)) onLanded?.("paywall");
  }

  function tapLocked(): void {
    dispatch({ type: "lockedTapped" });
    onLanded?.("paywall");
  }

  return { runRoast, runQuestions, runRewrite, tapLocked, rewriteAnswers, rewriteFacts };
}
