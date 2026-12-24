"use client";

import { useEffect, useReducer, useRef, type ReactNode } from "react";
import { flowReducer, INITIAL_FLOW_STATE } from "@/lib/flow/reducer";
import { canWriteNow, lostByStarting, wordsToGo } from "@/lib/flow/steps";
import { googleSignInHref } from "@/lib/auth/redirects";
import { REDPEN_COPY } from "@/features/redpen/copy";
import { JOURNEY_COLUMN } from "@/features/layout/styles";
import { STEP_COLUMN } from "@/features/redpen/styles";
import { useFlowActions } from "@/features/redpen/useFlowActions";
import { useFlowPersistence } from "@/features/redpen/useFlowPersistence";
import { useSlowAfter } from "@/features/redpen/useSlowAfter";
import { useHeadingFocus } from "@/features/redpen/useHeadingFocus";
import { useStepHistory } from "@/features/redpen/useStepHistory";
import { Paywall } from "@/features/redpen/components/Paywall";
import { HomeStep } from "@/features/redpen/components/steps/HomeStep";
import { StartStep } from "@/features/redpen/components/steps/StartStep";
import { DraftStep } from "@/features/redpen/components/steps/DraftStep";
import { MarkedStep } from "@/features/redpen/components/steps/MarkedStep";
import { WaitStep } from "@/features/redpen/components/steps/WaitStep";
import { WritingStep } from "@/features/redpen/components/steps/WritingStep";
import { QuestionStep } from "@/features/redpen/components/steps/QuestionStep";
import { PostStep } from "@/features/redpen/components/steps/PostStep";
import { AfterStep } from "@/features/redpen/components/steps/AfterStep";
import { LimitStep } from "@/features/redpen/components/steps/LimitStep";
import { MarkFailedStep } from "@/features/redpen/components/steps/MarkFailedStep";
import { SignInStep } from "@/features/redpen/components/steps/SignInStep";
import { FailedStep } from "@/features/redpen/components/steps/FailedStep";
import { ReturnStep } from "@/features/redpen/components/steps/ReturnStep";
import { PeopleBar } from "@/features/people/components/PeopleBar";
import { usePeople } from "@/features/people/usePeople";
import { useVoiceProfile } from "@/features/voice/useVoiceProfile";
import { VoiceSheet } from "@/features/voice/components/VoiceSheet";
import { useFactVault } from "@/features/vault/useFactVault";
import { useRecentPosts } from "@/features/posts/useRecentPosts";
import { VaultSheet } from "@/features/vault/components/VaultSheet";

/**
 * The homepage flow, one screen per step (spec 007): Home, Draft, Marked, questions one at a time, Post, After.
 * The step comes from the reducer; Back and Forward follow it (useStepHistory) and a reload keeps the tab's work
 * (useFlowPersistence). Waits, the limit screen and the failed screens are drawn over the step they belong to.
 * `landing` is true on `/`, whose first screen keeps the landing page's width.
 * `free` is how many free posts a new account gets; it is server configuration, so the page passes it in.
 */
export function StepFlow({ free, landing }: { free: number; landing: boolean }) {
  const [state, dispatch] = useReducer(flowReducer, INITIAL_FLOW_STATE);
  const { post, roastedPost, roast, questions, answers, rewrite, paywall, accessCode, rejectedCode, codeNotice, busy, error, signIn, markFailed, markOnLoad, step, questionIndex } =
    state;
  const people = usePeople();
  const voice = useVoiceProfile(accessCode.trim() !== "");
  const vault = useFactVault(accessCode.trim() !== "");
  const recent = useRecentPosts();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const limitErrorRef = useRef<HTMLParagraphElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const ready = useFlowPersistence(state, dispatch);
  useStepHistory({ step, questionIndex, dispatch, ready, headingRef });
  const slow = useSlowAfter(busy === "roast" || busy === "questions" || busy === "rewrite");
  const { runRoast, runQuestions, runRewrite, tapLocked, rewriteAnswers, rewriteFacts } = useFlowActions({
    state,
    dispatch,
    vault,
    voice,
    recent,
  });

  // On the marked step a failed second try keeps the marks on screen; that step shows the error itself.
  const draftNotMarked = markFailed && (step === "home" || step === "draft");
  // Sign-in and the failed rewrite are drawn over the last question. A restored flow has no error, so a load moves nothing.
  const rewriteStopped = step === "question" && !rewrite && paywall === null && busy === null && error !== null;
  const outOfPosts = paywall === "fixes" && busy === null;
  useHeadingFocus(draftNotMarked || rewriteStopped || outOfPosts, headingRef, limitErrorRef);
  // A wait replaces the whole screen, often after a tap far down a phone page. A rewrite of a finished post keeps the post.
  const waiting = busy === "roast" || busy === "questions" || (busy === "rewrite" && step !== "post");
  useHeadingFocus(waiting, headingRef, limitErrorRef);

  // "Mark my draft" was already pressed on /home. Starting clears the mark, so it runs once and a reload doesn't repeat it.
  const markNow = ready && markOnLoad;
  useEffect(() => {
    if (markNow) void runRoast(post);
    // Only when it becomes due: runRoast is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markNow]);

  // Nothing draws until the tab's saved work is back, so a reload never flashes Home before the step it was on.
  if (!ready || markOnLoad) return <section id="roast" className="theme-paper min-h-[60vh] bg-background" aria-busy="true" />;

  const notice: ReactNode = codeNotice && (
    <p role="alert" className="mt-4 max-w-2xl border-l-4 border-[var(--pen)] pl-4 text-foreground">
      {codeNotice}
    </p>
  );

  function screen(): ReactNode {
    const items = questions?.items ?? [];
    const changeAnswers = (): void => dispatch({ type: "goTo", step: "question", questionIndex: 0 });

    if (busy === "roast" || busy === "questions") {
      return <WaitStep key={busy} headingRef={headingRef} kind={busy} draft={busy === "roast" ? post : roastedPost} slow={slow} />;
    }

    if (busy === "rewrite" && step !== "post") {
      return <WritingStep headingRef={headingRef} draft={roastedPost} questions={items} answers={answers} slow={slow} />;
    }

    if (draftNotMarked) {
      return (
        <MarkFailedStep
          headingRef={headingRef}
          draft={post}
          onTryAgain={() => void runRoast(post)}
          onEdit={() => dispatch({ type: "goTo", step: "draft" })}
        />
      );
    }

    if (paywall === "fixes") {
      return (
        <LimitStep
          headingRef={headingRef}
          errorRef={limitErrorRef}
          free={free}
          posts={recent.posts}
          draft={roastedPost}
          questions={items}
          answers={answers}
          onChange={changeAnswers}
          initialCode={rejectedCode || accessCode}
          onUseCode={(code) => void runRewrite({ code, at: "fixes" })}
          busy={busy !== null}
          error={error}
          notice={notice}
        />
      );
    }

    if (step === "question" && questions && !rewrite && busy === null && (error || signIn)) {
      if (!signIn) {
        return (
          <FailedStep
            headingRef={headingRef}
            draft={roastedPost}
            questions={items}
            answers={answers}
            error={error ?? ""}
            onTryAgain={() => void runRewrite()}
            onChange={changeAnswers}
            busy={busy !== null}
            notice={notice}
          />
        );
      }
      const signInStep = (
        <SignInStep
          headingRef={headingRef}
          draft={roastedPost}
          questions={items}
          answers={answers}
          free={free}
          signInHref={googleSignInHref("/try")}
          onChange={changeAnswers}
          onCode={(code, onScreen) => {
            dispatch({ type: "codeLoaded", code });
            if (onScreen) void runRewrite({ code, at: "fixes" });
          }}
          notice={notice}
        />
      );
      if (error) return signInStep;
      // The mark without its error: the page was loaded again since, most likely on the way back from Google.
      return (
        <ReturnStep
          headingRef={headingRef}
          draft={roastedPost}
          questions={items}
          answers={answers}
          onWrite={() => void runRewrite()}
          onChange={changeAnswers}
          signedOut={signInStep}
        />
      );
    }

    if (step === "post" && rewrite) {
      // With no post left, a rewrite would swap this finished one for the limit screen.
      const canRewrite = accessCode.trim() !== "" || rewrite.result.remaining > 0;
      return (
        <PostStep
          headingRef={headingRef}
          // A new post starts fresh: nothing open, picked or already kept.
          key={rewrite.result.post}
          rewrite={rewrite}
          draft={roastedPost}
          free={free}
          onEdit={(text) => dispatch({ type: "editRewrite", text })}
          onLockedTap={tapLocked}
          paywall={
            paywall === "channels" ? (
              <div className="mt-6">
                <Paywall
                  initialCode={rejectedCode || accessCode}
                  onUseCode={(code) => void runRewrite({ code, at: "channels" })}
                  busy={busy !== null}
                  error={error}
                  copy={REDPEN_COPY.lockedPaywall}
                />
              </div>
            ) : null
          }
          answers={rewriteAnswers}
          facts={rewriteFacts}
          notice={notice}
          onKeep={() => vault.saveAnswers(rewriteAnswers)}
          storageRefused={vault.storageRefused}
          tools={
            <>
              <VoiceSheet
                profile={voice.profile}
                maxPosts={voice.maxPosts}
                onSave={voice.save}
                onRemove={voice.clear}
                onRewriteInVoice={voice.profile && !rewrite.result.voiced && canRewrite ? () => void runRewrite() : undefined}
                busy={busy !== null}
              />
              {/* Always shown: on a new browser the vault is empty and import is how facts come back. */}
              <VaultSheet vault={vault} />
            </>
          }
          scoreShare={roast?.scored ? { score: roast.score, headline: roast.roast.headline, token: roast.share.token } : null}
          onStartOver={() => dispatch({ type: "reset" })}
          onDone={() => dispatch({ type: "goTo", step: "after" })}
        />
      );
    }

    if (step === "after" && rewrite) {
      return (
        <AfterStep
          headingRef={headingRef}
          rewrite={rewrite}
          free={free}
          posts={recent.posts}
          answers={rewriteAnswers}
          facts={vault.facts}
          onKeep={() => vault.saveAnswers(rewriteAnswers)}
          storageRefused={vault.storageRefused}
          onBack={() => dispatch({ type: "goTo", step: "post" })}
          onStartOver={() => dispatch({ type: "reset" })}
        />
      );
    }

    if (step === "question" && questions) {
      const question = items[questionIndex];
      if (question) {
        return (
          <QuestionStep
            headingRef={headingRef}
            draft={roastedPost}
            questions={items}
            question={question}
            index={questionIndex}
            answers={answers}
            onAnswer={(answer) => dispatch({ type: "answer", id: question.id, answer })}
            onNext={() => dispatch({ type: "next" })}
            onSkip={() => dispatch({ type: "skip" })}
            onBack={() => dispatch({ type: "goTo", step: "question", questionIndex: questionIndex - 1 })}
            canWriteNow={canWriteNow(state)}
            wordsToGo={wordsToGo(state)}
            onWrite={() => void runRewrite()}
            fallback={questions.fallback}
            busy={busy !== null}
          />
        );
      }
    }

    if (step === "marked" && roast) {
      return (
        <MarkedStep
          headingRef={headingRef}
          roast={roast}
          post={roastedPost}
          onFix={() => void runQuestions()}
          onRetry={() => void runRoast(roastedPost)}
          onBack={() => dispatch({ type: "goTo", step: "draft" })}
          busy={busy !== null}
          error={error}
        />
      );
    }

    if (step === "draft") {
      return (
        <DraftStep
          headingRef={headingRef}
          inputRef={inputRef}
          post={post}
          onEdit={(text) => dispatch({ type: "edit", post: text })}
          onPaste={() => void runRoast(post)}
          busy={busy !== null}
          error={error}
        />
      );
    }

    if (!landing) {
      return (
        <StartStep
          headingRef={headingRef}
          onStart={(start) => dispatch({ type: "started", start })}
          lostBy={(start) => lostByStarting(state, start)}
          open={rewrite ? rewrite.text.trim() || rewrite.result.post : roastedPost}
          onReturn={() => dispatch({ type: "goTo", step: rewrite ? "post" : "question" })}
          onDraft={() => dispatch({ type: "goTo", step: "draft" })}
          onCode={(code) => dispatch({ type: "codeLoaded", code })}
        />
      );
    }

    return (
      <div className={STEP_COLUMN}>
        <HomeStep
          headingRef={headingRef}
          inputRef={inputRef}
          post={post}
          onEdit={(text) => dispatch({ type: "edit", post: text })}
          onRoast={() => void runRoast(post)}
          onCode={(code) => dispatch({ type: "codeLoaded", code })}
          busy={busy !== null}
        />
      </div>
    );
  }

  return (
    <section id="roast" className="theme-paper bg-background text-foreground">
      <div className={`${landing ? "mx-auto w-full max-w-5xl px-6" : JOURNEY_COLUMN} pt-6 empty:hidden`}>
        <PeopleBar people={people} canAdd={accessCode.trim() !== ""} />
      </div>
      <div key={`${busy ?? ""}|${paywall ?? ""}|${markFailed}|${step}|${questionIndex}`} className="step-enter">
        {screen()}
      </div>
    </section>
  );
}
