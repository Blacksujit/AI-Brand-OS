"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ROAST_LIMITS, type RoastResponse } from "@/lib/roast/schema";
import type { FixQuestion, FixRewriteResponse } from "@/lib/fix/schema";
import { roastPost, shareUrl } from "@/features/roast/api";
import { CURSED_EXAMPLES } from "@/features/roast/examples";
import { LOADING_LINE_INTERVAL_MS, LOADING_LINES, ROASTER_COPY } from "@/features/roast/copy";
import { headlineFont, penFont } from "@/features/roast/fonts";
import { RoastCard } from "@/features/roast/components/RoastCard";
import { ShareBar } from "@/features/roast/components/ShareBar";
import { loadAccessCode, saveAccessCode } from "@/features/offer/accessCode";
import { fetchQuestions, rewritePost } from "@/features/redpen/api";
import { FIX_LOADING_LINES, REDPEN_COPY, REWRITE_LOADING_LINES } from "@/features/redpen/copy";
import { CHIP_BUTTON, SOLID_BUTTON, TEXT_LINK, useLoadingLine } from "@/features/redpen/ui";
import { FixQuestions } from "@/features/redpen/components/FixQuestions";
import { Paywall } from "@/features/redpen/components/Paywall";
import { RewriteResult } from "@/features/redpen/components/RewriteResult";

type Busy = "roast" | "questions" | "rewrite" | null;

interface Questions {
  items: FixQuestion[];
  fallback: boolean;
}

interface Rewrite {
  result: FixRewriteResponse;
  text: string;
  paid: boolean;
}

const LOADING: Record<Exclude<Busy, null>, readonly string[]> = {
  roast: LOADING_LINES,
  questions: FIX_LOADING_LINES,
  rewrite: REWRITE_LOADING_LINES,
};

function scrollTo(ref: RefObject<HTMLElement | null>): void {
  requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
}

function Hero() {
  return (
    <div className="max-w-4xl">
      <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="pen-strike-bare text-xl text-muted-foreground sm:text-2xl">{ROASTER_COPY.heroStrike}</span>
        <span className={`${penFont.className} -rotate-2 text-[28px] leading-none text-[var(--pen-red)]`}>
          {ROASTER_COPY.heroStrikeNote}
        </span>
      </p>
      <h1
        className={`${headlineFont.className} mt-4 text-[56px] leading-[0.9] tracking-tight text-foreground sm:text-[96px]`}
      >
        {ROASTER_COPY.titleLead} <span className="whitespace-nowrap text-[var(--pen-red)]">{ROASTER_COPY.titleRed}</span>
      </h1>
      <p className="mt-5 max-w-[60ch] text-lg text-muted-foreground">{ROASTER_COPY.subtitle}</p>
    </div>
  );
}

/**
 * The homepage flow, one primary button per state: Roast it → Fix it → Rewrite → Post it.
 * Spec: docs/mvp/03_FIX_IT_SPEC.md §1. Nothing is stored server-side; the access code lives in localStorage.
 */
export function RedPenFlow() {
  const [post, setPost] = useState("");
  const [roastedPost, setRoastedPost] = useState("");
  const [roast, setRoast] = useState<RoastResponse | null>(null);
  const [questions, setQuestions] = useState<Questions | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [rewrite, setRewrite] = useState<Rewrite | null>(null);
  const [paywall, setPaywall] = useState(false);
  /** The last code the server accepted (or the stored one); a rejected code never becomes it. */
  const [accessCode, setAccessCode] = useState("");
  /** A code the server just rejected, kept in the field so a typo can be corrected. */
  const [rejectedCode, setRejectedCode] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const loadingLine = useLoadingLine(busy !== null, busy ? LOADING[busy] : LOADING_LINES, LOADING_LINE_INTERVAL_MS);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const roastRef = useRef<HTMLDivElement>(null);
  const questionsRef = useRef<HTMLDivElement>(null);
  const rewriteRef = useRef<HTMLDivElement>(null);
  const paywallRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setAccessCode(loadAccessCode());
  }, []);

  function clearFix(): void {
    setQuestions(null);
    setAnswers({});
    setRewrite(null);
    setPaywall(false);
    setRejectedCode("");
  }

  async function runRoast(text: string): Promise<void> {
    setBusy("roast");
    setError(null);
    const outcome = await roastPost(text);
    setBusy(null);
    if (!outcome.ok) {
      setError(outcome.message);
      return;
    }
    clearFix();
    setRoast(outcome.data);
    setRoastedPost(text);
    scrollTo(roastRef);
  }

  async function runQuestions(): Promise<void> {
    setBusy("questions");
    setError(null);
    const outcome = await fetchQuestions(roastedPost);
    setBusy(null);
    if (!outcome.ok) {
      setError(outcome.message);
      return;
    }
    setQuestions({ items: outcome.data.questions, fallback: outcome.data.source === "fallback" });
    setAnswers({});
    scrollTo(questionsRef);
  }

  async function runRewrite(code: string): Promise<void> {
    if (!questions) return;
    setBusy("rewrite");
    setError(null);
    const outcome = await rewritePost({
      post: roastedPost,
      answers: questions.items.map((question) => ({ ...question, answer: (answers[question.id] ?? "").trim() })),
      accessCode: code || undefined,
    });
    setBusy(null);
    if (outcome.ok) {
      if (code) {
        saveAccessCode(code);
        setAccessCode(code);
      }
      setRejectedCode("");
      setPaywall(false);
      setRewrite({ result: outcome.data, text: outcome.data.post, paid: Boolean(code) });
      scrollTo(rewriteRef);
      return;
    }
    setError(outcome.message);
    // 402: out of free fixes. 400 with a code: the code is wrong, so show the code field again.
    // Scroll there: a code typed under the locked cards is far below the paywall.
    if (outcome.status === 402 || (outcome.status === 400 && code)) {
      setRejectedCode(outcome.status === 400 ? code : "");
      setPaywall(true);
      scrollTo(paywallRef);
    }
  }

  function applyCode(code: string): void {
    void runRewrite(code);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runRoast(post);
  }

  function tryExample(example: string): void {
    setPost(example);
    void runRoast(example);
  }

  function reset(): void {
    clearFix();
    setRoast(null);
    setPost("");
    setError(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const status = (
    <>
      <p aria-live="polite" className="mt-4 min-h-6 text-muted-foreground">
        {loadingLine}
      </p>
      {error && !paywall && (
        <p role="alert" className="max-w-3xl border border-[var(--pen-red)] px-4 py-3 text-sm text-[var(--pen-red)]">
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
          <label htmlFor="roast-post" className="sr-only">
            {ROASTER_COPY.inputLabel}
          </label>
          <textarea
            id="roast-post"
            ref={inputRef}
            value={post}
            onChange={(event) => setPost(event.target.value)}
            maxLength={ROAST_LIMITS.postMax}
            rows={7}
            placeholder={ROASTER_COPY.placeholder}
            className="ruled-sheet block w-full resize-y px-5 py-4 text-[17px] text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pen-red)] focus-visible:ring-offset-2"
          />
          <div className="mt-2 text-right text-xs tabular-nums text-muted-foreground">
            {post.length}/{ROAST_LIMITS.postMax}
          </div>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">{ROASTER_COPY.examplesLabel}</span>
              {CURSED_EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => tryExample(example.post)}
                  className={CHIP_BUTTON}
                >
                  {example.label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy !== null}
              className={roast ? `${CHIP_BUTTON} shrink-0` : `${SOLID_BUTTON} shrink-0 text-lg`}
            >
              {ROASTER_COPY.submit}
            </button>
          </div>
          {!roast && status}
        </form>

        <div ref={roastRef} className="scroll-mt-8">
          {roast && (
            <div className="mt-12 space-y-10">
              <RoastCard key={roast.share.token ?? roastedPost} result={roast} post={roastedPost} />

              {!questions && (
                <div className="max-w-2xl border border-foreground bg-[var(--paper-sheet)] p-6 sm:p-8">
                  <h3 className="text-2xl font-extrabold text-foreground">{REDPEN_COPY.fixTitle}</h3>
                  <p className="mt-2 text-muted-foreground">{REDPEN_COPY.fixBody}</p>
                  <button
                    type="button"
                    onClick={() => void runQuestions()}
                    disabled={busy !== null}
                    className={`${SOLID_BUTTON} mt-5 text-lg`}
                  >
                    {REDPEN_COPY.fixButton}
                  </button>
                </div>
              )}

              <div>
                <p className="mb-3 text-sm text-muted-foreground">{REDPEN_COPY.shareLabel}</p>
                <ShareBar score={roast.score} headline={roast.roast.headline} url={shareUrl(origin, roast.share.token)} />
              </div>
            </div>
          )}
        </div>

        <div ref={questionsRef} className="scroll-mt-8">
          {questions && (
            <div className="mt-14">
              <FixQuestions
                questions={questions.items}
                answers={answers}
                onAnswer={(id, answer) => setAnswers((current) => ({ ...current, [id]: answer }))}
                onSubmit={() => void runRewrite(accessCode.trim())}
                busy={busy !== null}
                fallback={questions.fallback}
              />
            </div>
          )}
          {paywall && (
            <div ref={paywallRef} className="mt-10 scroll-mt-6">
              <Paywall initialCode={rejectedCode || accessCode}onUseCode={applyCode} busy={busy !== null} />
              {error && (
                <p role="alert" className="mt-3 max-w-2xl text-sm text-[var(--pen-red)]">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        {roast && <div className="max-w-3xl">{status}</div>}

        <div ref={rewriteRef} className="scroll-mt-8">
          {rewrite && (
            <div className="mt-14">
              <RewriteResult
                result={rewrite.result}
                text={rewrite.text}
                onTextChange={(text) => setRewrite((current) => (current ? { ...current, text } : current))}
                paid={rewrite.paid}
                accessCode={accessCode}
                onUseCode={applyCode}
                busy={busy !== null}
              />
            </div>
          )}
        </div>

        {roast && (
          <button type="button" onClick={reset} className={`${TEXT_LINK} mt-12`}>
            {rewrite ? REDPEN_COPY.again : ROASTER_COPY.again}
          </button>
        )}
      </div>
    </section>
  );
}
