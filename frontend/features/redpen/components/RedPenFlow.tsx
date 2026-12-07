"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ROAST_LIMITS } from "@/lib/roast/schema";
import { flowReducer, hasLongAnswer, INITIAL_FLOW_STATE, isSpokenPost, opensPaywall, postToRewrite } from "@/lib/flow/reducer";
import type { FlowBusy, PaywallPlace } from "@/lib/flow/types";
import { roastPost, shareUrl } from "@/features/roast/api";
import { CURSED_EXAMPLES } from "@/features/roast/examples";
import { LOADING_LINE_INTERVAL_MS, LOADING_LINES, ROASTER_COPY } from "@/features/roast/copy";
import { headlineFont, penFont } from "@/features/roast/fonts";
import { RoastCard } from "@/features/roast/components/RoastCard";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { forgetAccessCode, loadAccessCode, saveAccessCode } from "@/features/offer/accessCode";
import { fetchQuestions, rewritePost } from "@/features/redpen/api";
import { FIX_LOADING_LINES, REDPEN_COPY, REWRITE_LOADING_LINES } from "@/features/redpen/copy";
import { CHIP_BUTTON, SOLID_BUTTON, TEXT_BUTTON, TEXT_LINK } from "@/features/redpen/styles";
import { scrollToRef, useLoadingLine } from "@/features/redpen/ui";
import { LivePenInput } from "@/features/redpen/components/LivePenInput";
import { FixQuestions } from "@/features/redpen/components/FixQuestions";
import { Paywall } from "@/features/redpen/components/Paywall";
import { RewriteResult } from "@/features/redpen/components/RewriteResult";
import { promptExemplars } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import { useVoiceProfile } from "@/features/voice/useVoiceProfile";
import { VoiceSheet } from "@/features/voice/components/VoiceSheet";
import type { FixAnswer, FixRewriteRequest } from "@/lib/fix/schema";
import { codeToBlame, rewriteWithSavedCode, type RewriteResult as RewriteOutcome } from "@/lib/fix/savedCode";
import { useFactVault } from "@/features/vault/useFactVault";
import { VaultSavePrompt } from "@/features/vault/components/VaultSavePrompt";
import { VaultSheet } from "@/features/vault/components/VaultSheet";
import { selectFacts, toRewriteFacts } from "@/lib/vault/select";
import { VAULT_LIMITS, type Fact } from "@/lib/vault/vault";
import { VOICE_STOPWORDS } from "@/lib/voice/stopwords";
import { TalkButton } from "@/features/talk/components/TalkButton";
import { TALK_COPY } from "@/features/talk/copy";
import { spokenRefusal } from "@/lib/talk/copy";

const LOADING: Record<Exclude<FlowBusy, null>, readonly string[]> = {
  roast: LOADING_LINES,
  questions: FIX_LOADING_LINES,
  rewrite: REWRITE_LOADING_LINES,
};

const SPOKEN_POST_SECONDS = 120;
/** `talkingAt` for the post box; a question uses its own id. */
const POST_BOX = "post";

function Hero() {
  return (
    <div className="max-w-4xl">
      <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="pen-strike-bare text-xl text-muted-foreground sm:text-2xl">{ROASTER_COPY.heroStrike}</span>
        <span className={`${penFont.className} -rotate-2 text-[28px] leading-none text-[var(--pen)]`}>
          {ROASTER_COPY.heroStrikeNote}
        </span>
      </p>
      <h1
        className={`${headlineFont.className} mt-4 text-[56px] leading-[0.9] tracking-tight text-foreground sm:text-[96px]`}
      >
        {ROASTER_COPY.titleLead} <span className="whitespace-nowrap text-[var(--pen)]">{ROASTER_COPY.titleRed}</span>
      </h1>
      <p className="mt-5 max-w-[60ch] text-lg text-muted-foreground">{ROASTER_COPY.subtitle}</p>
    </div>
  );
}

/**
 * The homepage flow, one primary button per state: Roast it → Fix it → Rewrite → Post it.
 * Talking instead skips the roast: correct the transcript, answer what you like → Write my post → Post it (spec 006).
 * Spec: docs/mvp/03_FIX_IT_SPEC.md §1; state machine: lib/flow (spec 05 §6).
 * Nothing is stored server-side; the access code lives in localStorage.
 */
export function RedPenFlow() {
  const [state, dispatch] = useReducer(flowReducer, INITIAL_FLOW_STATE);
  const { post, spoken, askingAbout, roastedPost, roast, questions, answers, rewrite, paywall, accessCode, rejectedCode, codeNotice, busy, error } =
    state;
  const spokenPost = isSpokenPost(state);
  const [origin, setOrigin] = useState("");
  // Where the one recording on the page is. Its own button stays enabled, so it keeps keyboard focus.
  const [talkingAt, setTalkingAt] = useState<string | null>(null);
  const talking = talkingAt !== null;
  const onPostTalking = useCallback((on: boolean) => setTalkingAt(on ? POST_BOX : null), []);
  const voice = useVoiceProfile(accessCode.trim() !== "");
  const vault = useFactVault(accessCode.trim() !== "");
  // The answers sent with the latest successful rewrite: the ones the save prompt keeps.
  const [rewriteAnswers, setRewriteAnswers] = useState<FixAnswer[]>([]);
  // The facts sent with the last rewrite, in request order: fact chips read their date from here.
  const [rewriteFacts, setRewriteFacts] = useState<Fact[]>([]);
  const loadingLine = useLoadingLine(busy !== null, busy ? LOADING[busy] : LOADING_LINES, LOADING_LINE_INTERVAL_MS);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const roastRef = useRef<HTMLDivElement>(null);
  const questionsRef = useRef<HTMLDivElement>(null);
  const rewriteRef = useRef<HTMLDivElement>(null);
  const paywallRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    dispatch({ type: "codeLoaded", code: loadAccessCode() });
  }, []);

  async function runRoast(text: string, fillInput = false): Promise<void> {
    dispatch({ type: "roastStarted", post: fillInput ? text : undefined });
    const outcome = await roastPost(text);
    if (!outcome.ok) {
      dispatch({ type: outcome.refused ? "roastRefused" : "roastFailed", message: outcome.message });
      return;
    }
    dispatch({ type: "roastSucceeded", roast: outcome.data, post: text });
    scrollToRef(roastRef);
  }

  async function runQuestions(): Promise<void> {
    dispatch({ type: "questionsStarted" });
    const outcome = await fetchQuestions(roastedPost);
    if (!outcome.ok) {
      dispatch({ type: "questionsFailed", message: outcome.message });
      return;
    }
    dispatch({ type: "questionsSucceeded", items: outcome.data.questions, fallback: outcome.data.source === "fallback" });
    scrollToRef(questionsRef);
  }

  /** Questions about a transcript that just arrived. No scrolling: the visitor is checking the text. */
  async function askAboutTranscript(about: string): Promise<void> {
    const outcome = await fetchQuestions(about);
    if (outcome.ok) {
      const { questions: items, source } = outcome.data;
      dispatch({ type: "spokenQuestionsSucceeded", about, items, fallback: source === "fallback" });
    } else {
      dispatch({ type: "spokenQuestionsFailed", about, message: spokenRefusal(outcome.status, outcome.reason) });
    }
  }

  /** Sends with the saved code, or without one if the server refuses it. Returns the code that counted. */
  async function sendWithSavedCode(request: FixRewriteRequest): Promise<{ outcome: RewriteOutcome; code: string }> {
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

  /** `typed` is a code just entered in the Pro panel, and where; without it the saved code is used. */
  async function runRewrite(typed?: { code: string; at: PaywallPlace }): Promise<void> {
    if (!questions && !spokenPost) return;
    const from = typed?.at ?? "fixes";
    // The server would answer 400, which with a code reads as a wrong code.
    if (hasLongAnswer(answers)) {
      dispatch({ type: "rewriteFailed", message: TALK_COPY.answersTooLong, status: 0, code: "", from });
      return;
    }
    dispatch({ type: "rewriteStarted" });
    const text = postToRewrite(state);
    const sent = (questions?.items ?? []).map((question) => ({ ...question, answer: (answers[question.id] ?? "").trim() }));
    const chosen = selectFacts(vault.facts, text, VAULT_LIMITS.perRequest, VOICE_STOPWORDS);
    const facts = toRewriteFacts(chosen);
    const request: FixRewriteRequest = {
      post: text,
      answers: sent,
      accessCode: (typed?.code ?? accessCode.trim()) || undefined,
      voice: voice.profile
        ? { exemplars: promptExemplars(voice.profile, DEFAULT_VOICE_METRICS), stats: voice.profile.stats }
        : undefined,
      facts: facts.length > 0 ? facts : undefined,
      spoken: spokenPost || undefined,
    };
    const { outcome, code } = typed
      ? { outcome: await rewritePost(request), code: typed.code }
      : await sendWithSavedCode(request);
    if (outcome.ok) {
      if (code) saveAccessCode(code);
      setRewriteAnswers(sent);
      setRewriteFacts(chosen);
      dispatch({ type: "rewriteSucceeded", result: outcome.data, code });
      scrollToRef(rewriteRef);
      return;
    }
    const blamed = codeToBlame(outcome, code);
    const refusal = spokenPost && !outcome.codeProblem ? spokenRefusal(outcome.status, outcome.reason) : null;
    dispatch({ type: "rewriteFailed", message: refusal ?? outcome.message, status: outcome.status, code: blamed, from });
    if (opensPaywall(outcome.status, blamed)) scrollToRef(paywallRef);
  }

  function tapLocked(): void {
    dispatch({ type: "lockedTapped" });
    scrollToRef(paywallRef);
  }

  const notice = codeNotice && (
    <p role="alert" className="mb-6 max-w-2xl border-l-4 border-[var(--pen)] pl-4 text-foreground">
      {codeNotice}
    </p>
  );

  /** The Pro panel, if it is open at this place. `paywallRef` works because only one can be. */
  function paywallAt(place: PaywallPlace): ReactNode {
    if (paywall !== place) return null;
    return (
      <div ref={paywallRef} className="mt-10 scroll-mt-6">
        {place === "fixes" && notice}
        <Paywall
          initialCode={rejectedCode || accessCode}
          onUseCode={(code) => void runRewrite({ code, at: place })}
          busy={busy !== null || talking}
          error={error}
          copy={place === "channels" ? REDPEN_COPY.lockedPaywall : undefined}
        />
      </div>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!spoken) void runRoast(post);
  }

  function showTranscript(text: string): void {
    dispatch({ type: "transcribed", text });
    void askAboutTranscript(text);
    // The visitor has to check it, so keyboard and screen reader users land in it.
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    scrollToRef(boxRef);
  }

  function tryExample(example: string): void {
    void runRoast(example, true);
  }

  function reset(): void {
    dispatch({ type: "reset" });
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const started = roast !== null || questions !== null || spokenPost;
  const status = (
    <>
      <p aria-live="polite" className="mt-4 min-h-6 text-muted-foreground">
        {loadingLine}
      </p>
      {error && !paywall && (
        <p role="alert" className="max-w-3xl border border-[var(--pen)] px-4 py-3 text-sm text-[var(--pen)]">
          {error}
        </p>
      )}
    </>
  );

  return (
    <section id="roast" className="theme-paper scroll-mt-12 bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-10 sm:pt-16">
        <Hero />

        <form onSubmit={onSubmit} className="mt-10 max-w-3xl">
          <div ref={boxRef} className="scroll-mt-8">
            <LivePenInput
              id="roast-post"
              inputRef={inputRef}
              value={post}
              onChange={(text) => dispatch({ type: "edit", post: text })}
              maxLength={ROAST_LIMITS.postMax}
              placeholder={ROASTER_COPY.placeholder}
              label={spoken ? TALK_COPY.transcriptLabel : ROASTER_COPY.inputLabel}
              transcript={spoken}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            <span id="post-privacy-note">{ROASTER_COPY.privacyNote}</span>{" "}
            {/* A new tab: leaving the page would lose the text and any recording. */}
            <Link href="/legal/privacy" target="_blank" className={TEXT_LINK}>
              {ROASTER_COPY.privacyLink}
            </Link>
          </p>

          <div className="mt-4">
            <TalkButton
              label={spoken ? TALK_COPY.buttonAgain : TALK_COPY.button}
              maxSeconds={SPOKEN_POST_SECONDS}
              onText={showTranscript}
              disabled={busy !== null || (talking && talkingAt !== POST_BOX)}
              describedBy="post-privacy-note"
              hint={TALK_COPY.languages}
              onBusyChange={onPostTalking}
            />
          </div>

          {/* A transcript has one main button, "Write my post" below the questions (ADR-009). */}
          {!spoken && (
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">{ROASTER_COPY.examplesLabel}</span>
                {CURSED_EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    disabled={busy !== null || talking}
                    onClick={() => tryExample(example.post)}
                    className={CHIP_BUTTON}
                  >
                    {example.label}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={busy !== null || talking}
                className={started ? `${CHIP_BUTTON} shrink-0` : `${SOLID_BUTTON} shrink-0 text-lg`}
              >
                {ROASTER_COPY.submit}
              </button>
            </div>
          )}
          {!started && status}
        </form>

        <div ref={roastRef} className="scroll-mt-8">
          {roast && (
            <div className="mt-12 space-y-10">
              {roast.scored ? (
                <RoastCard key={roast.share.token ?? roastedPost} result={roast} post={roastedPost} />
              ) : (
                // Not English: the plain reason instead of a false 0; questions below still work (spec 002 US4).
                <p className="max-w-2xl border-l-4 border-[var(--pen)] pl-4 text-lg text-foreground">{roast.message}</p>
              )}

              {!questions && (
                <div className="max-w-2xl border border-foreground bg-[var(--sheet)] p-6 sm:p-8">
                  <h3 className="text-2xl font-extrabold text-foreground">{REDPEN_COPY.fixTitle}</h3>
                  <p className="mt-2 text-muted-foreground">{REDPEN_COPY.fixBody}</p>
                  <button
                    type="button"
                    onClick={() => void runQuestions()}
                    disabled={busy !== null || talking}
                    className={`${SOLID_BUTTON} mt-5 text-lg`}
                  >
                    {REDPEN_COPY.fixButton}
                  </button>
                </div>
              )}

              {roast.scored && (
                <div>
                  <p className="mb-3 text-sm text-muted-foreground">{REDPEN_COPY.shareLabel}</p>
                  <ShareBar
                    score={roast.score}
                    headline={roast.roast.headline}
                    url={shareUrl(origin, roast.share.token)}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={questionsRef} className="scroll-mt-8">
          {(questions || spokenPost) && (
            <div className={roast ? "mt-14" : "mt-10"}>
              <FixQuestions
                questions={questions?.items ?? []}
                answers={answers}
                onAnswer={(id, answer) => dispatch({ type: "answer", id, answer })}
                onSpokenAnswer={(id, text) => dispatch({ type: "answerSpoken", id, text })}
                onTalking={setTalkingAt}
                talkingAt={talkingAt}
                onSubmit={() => void runRewrite()}
                busy={busy !== null}
                fallback={questions?.fallback ?? false}
                quiet={rewrite !== null || paywall === "fixes"}
                spoken={
                  spokenPost
                    ? {
                        pending: askingAbout !== null,
                        missing: !questions && askingAbout === null && !rewrite && busy === null && error === null,
                      }
                    : undefined
                }
              />
            </div>
          )}
          {paywallAt("fixes")}
        </div>

        {started && <div className="max-w-3xl">{status}</div>}

        <div ref={rewriteRef} className="scroll-mt-8">
          {paywall !== "fixes" && busy === null && notice && <div className="mt-10">{notice}</div>}
          {rewrite && (
            <div className="mt-14">
              <RewriteResult
                result={rewrite.result}
                text={rewrite.text}
                onTextChange={(text) => dispatch({ type: "editRewrite", text })}
                paid={rewrite.paid}
                onLockedTap={tapLocked}
                paywall={paywallAt("channels")}
                answers={rewriteAnswers}
                facts={rewriteFacts}
                copy={spokenPost ? TALK_COPY.result : undefined}
                spoken={spokenPost}
              />
              {rewriteAnswers.some((item) => item.answer !== "") && (
                <div className="mt-8">
                  <VaultSavePrompt
                    savedFor={rewrite.result}
                    onSave={() => vault.saveAnswers(rewriteAnswers)}
                    storageRefused={vault.storageRefused}
                  />
                </div>
              )}
              <div className="mt-14">
                <VoiceSheet
                  profile={voice.profile}
                  maxPosts={voice.maxPosts}
                  onSave={voice.save}
                  onRemove={voice.clear}
                  onRewriteInVoice={
                    voice.profile && !rewrite.result.voiced ? () => void runRewrite() : undefined
                  }
                  busy={busy !== null || talking}
                />
              </div>
            </div>
          )}
        </div>

        {/* Always shown: on a new browser the vault is empty and import is how facts come back (US4 #2). */}
        <div className="mt-14">
          <VaultSheet
            facts={vault.facts}
            onEdit={vault.edit}
            onRemove={vault.remove}
            onExport={vault.exportFile}
            onImport={vault.importFile}
            storageRefused={vault.storageRefused}
          />
        </div>

        {started && (
          <button type="button" onClick={reset} className={`${TEXT_BUTTON} mt-12`}>
            {rewrite ? REDPEN_COPY.again : roast ? ROASTER_COPY.again : TALK_COPY.startAgain}
          </button>
        )}
      </div>
    </section>
  );
}
