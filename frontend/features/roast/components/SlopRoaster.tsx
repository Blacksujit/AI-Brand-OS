"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Flame, Loader2, RotateCcw } from "lucide-react";
import { ROAST_LIMITS, type RoastResponse } from "@/lib/roast/schema";
import { roastPost, shareUrl } from "@/features/roast/api";
import { CURSED_EXAMPLES } from "@/features/roast/examples";
import { LOADING_LINE_INTERVAL_MS, LOADING_LINES, ROASTER_COPY } from "@/features/roast/copy";
import { RoastCard } from "@/features/roast/components/RoastCard";
import { ShareBar } from "@/features/roast/components/ShareBar";

interface SlopRoasterProps {
  /** Called by "write mine": the roasted post when the visitor says it is theirs, otherwise null. */
  onWriteMine: (ownPost: string | null) => void;
}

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

interface WriteMineProps {
  onWriteMine: () => void;
  isMine: boolean;
  onIsMineChange: (value: boolean) => void;
}

function WriteMine({ onWriteMine, isMine, onIsMineChange }: WriteMineProps) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-[#F3F0EE]/25 p-6 text-center sm:p-8">
      <h3 className="text-2xl font-extrabold">{ROASTER_COPY.ctaTitle}</h3>
      <p className="mx-auto mt-2 max-w-lg text-[#F3F0EE]/70">{ROASTER_COPY.ctaBody}</p>
      <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-sm text-[#F3F0EE]/80">
        <input
          type="checkbox"
          checked={isMine}
          onChange={(event) => onIsMineChange(event.target.checked)}
          className="h-4 w-4 accent-orange-500"
        />
        {ROASTER_COPY.ctaMine}
      </label>
      <div className="mt-5">
        <button
          type="button"
          onClick={onWriteMine}
          className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-7 py-3.5 font-bold text-[#141413] transition hover:scale-[1.04] active:scale-95"
        >
          {ROASTER_COPY.ctaButton} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/** Roast-first hero: paste a post, get a Slop Score, a roast and a share card. */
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
    <section id="roast" className="scroll-mt-12 bg-[#141413] text-[#F3F0EE]">
      <div className="mx-auto max-w-4xl px-6 pb-20 pt-16 sm:pt-24">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 px-3 py-1 font-mono text-xs uppercase tracking-widest text-orange-400">
            <Flame className="h-3.5 w-3.5" /> {ROASTER_COPY.eyebrow}
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            {ROASTER_COPY.title}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-[#F3F0EE]/70">{ROASTER_COPY.subtitle}</p>
        </div>

        <form onSubmit={onSubmit} className="mt-10">
          <label htmlFor="roast-post" className="sr-only">
            Post to roast
          </label>
          <textarea
            id="roast-post"
            ref={inputRef}
            value={post}
            onChange={(event) => setPost(event.target.value)}
            maxLength={ROAST_LIMITS.postMax}
            rows={7}
            placeholder={ROASTER_COPY.placeholder}
            className="w-full resize-y rounded-2xl border-2 border-[#F3F0EE]/15 bg-[#1F1F1D] p-5 text-base text-[#F3F0EE] placeholder:text-[#F3F0EE]/35 focus:border-orange-500 focus:outline-none"
          />
          <div className="mt-1 text-right font-mono text-xs text-[#F3F0EE]/40">
            {post.length}/{ROAST_LIMITS.postMax}
          </div>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[#F3F0EE]/60">{ROASTER_COPY.examplesLabel}</span>
              {CURSED_EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  disabled={loading}
                  onClick={() => tryExample(example.post)}
                  className="rounded-full border border-[#F3F0EE]/20 px-3 py-1.5 text-sm transition hover:border-orange-500 hover:text-orange-400 disabled:opacity-50"
                >
                  {example.label}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-orange-500 px-8 py-3.5 text-lg font-extrabold text-[#141413] transition hover:scale-[1.04] active:scale-95 disabled:scale-100 disabled:opacity-70"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Flame className="h-5 w-5" />}
              {ROASTER_COPY.submit}
            </button>
          </div>

          <p aria-live="polite" className="mt-4 min-h-6 text-center text-[#F3F0EE]/70">
            {loading ? loadingLine : ""}
          </p>
          {error && (
            <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm">
              {error}
            </p>
          )}
        </form>

        <div ref={resultRef} className="scroll-mt-8">
          {result && (
            <div className="mt-8 space-y-10">
              <RoastCard result={result} />
              <ShareBar score={result.score} headline={result.roast.headline} url={shareUrl(origin, result.share.token)} />
              <div className="text-center">
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-2 text-sm text-[#F3F0EE]/60 underline-offset-4 hover:text-[#F3F0EE] hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {ROASTER_COPY.again}
                </button>
              </div>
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
