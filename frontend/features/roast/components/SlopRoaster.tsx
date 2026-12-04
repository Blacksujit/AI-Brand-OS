"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ROAST_LIMITS, type RoastResponse } from "@/lib/roast/schema";
import { roastPost, shareUrl } from "@/features/roast/api";
import { CURSED_EXAMPLES } from "@/features/roast/examples";
import { LOADING_LINE_INTERVAL_MS, LOADING_LINES, ROASTER_COPY } from "@/features/roast/copy";
import { headlineFont, penFont } from "@/features/roast/fonts";
import { RoastCard } from "@/features/roast/components/RoastCard";
import { ShareBar } from "@/features/roast/components/ShareBar";

interface SlopRoasterProps {
  /** Called by "write mine": the roasted post when the visitor says it is theirs, otherwise null. */
  onWriteMine: (ownPost: string | null) => void;
}

const SOLID_BUTTON =
  "inline-flex items-center justify-center rounded-[4px] border border-foreground bg-foreground px-7 py-3 font-bold text-background transition-opacity hover:opacity-90 disabled:opacity-60";
const CHIP_BUTTON =
  "rounded-[4px] border border-muted-foreground px-3 py-1.5 text-sm text-foreground transition-colors hover:border-[var(--pen-red)] hover:text-[var(--pen-red)] disabled:opacity-50";

/** Cycles through the loading lines while `active` is true. */
function useLoadingLine(active: boolean): string {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active) return;
    setIndex(0);
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % LOADING_LINES.length), LOADING_LINE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active]);
  return LOADING_LINES[index] ?? "";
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

interface WriteMineProps {
  onWriteMine: () => void;
  isMine: boolean;
  onIsMineChange: (value: boolean) => void;
}

function WriteMine({ onWriteMine, isMine, onIsMineChange }: WriteMineProps) {
  return (
    <div className="max-w-2xl border border-foreground p-6 sm:p-8">
      <h3 className="text-2xl font-extrabold text-foreground">{ROASTER_COPY.ctaTitle}</h3>
      <p className="mt-2 text-muted-foreground">{ROASTER_COPY.ctaBody}</p>
      <label className="mt-5 flex cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={isMine}
          onChange={(event) => onIsMineChange(event.target.checked)}
          className="h-4 w-4 accent-foreground"
        />
        {ROASTER_COPY.ctaMine}
      </label>
      <button type="button" onClick={onWriteMine} className={`${SOLID_BUTTON} mt-5`}>
        {ROASTER_COPY.ctaButton}
      </button>
    </div>
  );
}

/** Roast-first hero: paste a post, see the slop marked in red, get a score and a share card. */
export function SlopRoaster({ onWriteMine }: SlopRoasterProps) {
  const [post, setPost] = useState("");
  const [roastedPost, setRoastedPost] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RoastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isMine, setIsMine] = useState(false);
  const [origin, setOrigin] = useState("");
  const loadingLine = useLoadingLine(loading);
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => setOrigin(window.location.origin), []);

  async function roast(text: string): Promise<void> {
    setLoading(true);
    setError(null);
    const outcome = await roastPost(text);
    setLoading(false);
    if (!outcome.ok) {
      setError(outcome.message);
      return;
    }
    setResult(outcome.data);
    setRoastedPost(text);
    setIsMine(false);
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void roast(post);
  }

  function tryExample(example: string): void {
    setPost(example);
    void roast(example);
  }

  function reset(): void {
    setResult(null);
    setPost("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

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
                  disabled={loading}
                  onClick={() => tryExample(example.post)}
                  className={CHIP_BUTTON}
                >
                  {example.label}
                </button>
              ))}
            </div>
            <button type="submit" disabled={loading} className={`${SOLID_BUTTON} shrink-0 text-lg`}>
              {ROASTER_COPY.submit}
            </button>
          </div>

          <p aria-live="polite" className="mt-4 min-h-6 text-muted-foreground">
            {loading ? loadingLine : ""}
          </p>
          {error && (
            <p role="alert" className="border border-[var(--pen-red)] px-4 py-3 text-sm text-[var(--pen-red)]">
              {error}
            </p>
          )}
        </form>

        <div ref={resultRef} className="scroll-mt-8">
          {result && (
            <div className="mt-12 space-y-10">
              <RoastCard key={result.share.token ?? roastedPost} result={result} post={roastedPost} />
              <ShareBar score={result.score} headline={result.roast.headline} url={shareUrl(origin, result.share.token)} />
              <button
                type="button"
                onClick={reset}
                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {ROASTER_COPY.again}
              </button>
              <WriteMine
                isMine={isMine}
                onIsMineChange={setIsMine}
                onWriteMine={() => onWriteMine(isMine ? roastedPost : null)}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
