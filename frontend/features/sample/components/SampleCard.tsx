"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LARGE_OUTLINE_BUTTON } from "@/features/redpen/styles";
import { SAMPLE_SEGMENTS, SAMPLE_STAMP, SAMPLE_TAG } from "@/features/sample/sampleDraft";
import { PEN_TIMING, penFrames, planPen, type MarkBox } from "@/features/sample/penPlan";
import { SAMPLE_COPY as copy } from "@/features/sample/copy";

type State = "idle" | "playing" | "done";

interface SampleCardProps {
  /** Id of the field the "Paste mine" button moves you to. Without it the button is not shown. */
  pasteTargetId?: string;
}

const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";

/**
 * A taped sample draft. A red pen slides in, strikes each generic phrase, circles one, stamps the
 * verdict and leaves. Decoration only: the phrases and notes are real text, and reduced motion
 * (or Skip) shows the finished page at once. The pen and marks never change the card's size.
 */
export function SampleCard({ pasteTargetId }: SampleCardProps) {
  const [state, setState] = useState<State>("idle");
  const [reduced, setReduced] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const penRef = useRef<SVGSVGElement>(null);
  const running = useRef<Animation[]>([]);

  const stop = useCallback((): void => {
    for (const a of running.current) a.cancel();
    running.current = [];
  }, []);

  const finish = useCallback((): void => {
    stop();
    setState("done");
  }, [stop]);

  const play = useCallback((): void => {
    const card = cardRef.current;
    const pen = penRef.current;
    if (!card || !pen || typeof card.animate !== "function") {
      setState("done");
      return;
    }
    stop();
    const marks = Array.from(card.querySelectorAll<HTMLElement>("[data-mark]"));
    const boxes: MarkBox[] = marks.map((m) => ({ left: m.offsetLeft, top: m.offsetTop, width: m.offsetWidth, height: m.offsetHeight }));
    const plan = planPen(boxes);
    const all: Animation[] = [];
    const run = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): void => {
      all.push(el.animate(frames, { fill: "both", ...options }));
    };

    plan.steps.forEach((step, i) => {
      const mark = marks[i];
      if (!mark) return;
      const strike = mark.querySelector("[data-strike]");
      const ring = mark.querySelector("[data-ring]");
      const note = mark.querySelector("[data-note]");
      if (strike) run(strike, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { delay: step.at, duration: step.duration, easing: EASE });
      if (ring) run(ring, [{ opacity: 0, transform: "scale(1.25) rotate(-3deg)" }, { opacity: 1, transform: "scale(1) rotate(-1deg)" }], { delay: step.at, duration: step.duration, easing: EASE });
      if (note) run(note, [{ opacity: 0, transform: "rotate(-4deg) translateY(6px)" }, { opacity: 1, transform: "rotate(-4deg)" }], { delay: step.at + step.duration * 0.6, duration: 260, easing: "ease-out" });
    });

    const stamp = card.querySelector("[data-stamp]");
    if (stamp) {
      run(stamp, [{ opacity: 0, transform: "rotate(-11deg) scale(2.2)" }, { opacity: 0.92, transform: "rotate(-11deg) scale(1)" }], {
        delay: plan.stampAt,
        duration: PEN_TIMING.stampDuration,
        easing: "cubic-bezier(0.3, 1.6, 0.5, 1)",
      });
    }

    const frames = penFrames(plan);
    if (frames.length > 0) {
      run(
        pen,
        frames.map((f) => ({ offset: f.offset, opacity: f.opacity, transform: `translate(${f.x - 4}px, ${f.y - 40}px) rotate(6deg)` })),
        { duration: plan.total, easing: "ease-in-out" },
      );
    }

    running.current = all;
    setState("playing");
    Promise.all(all.map((a) => a.finished))
      .then(() => {
        if (running.current === all) finish();
      })
      .catch(() => undefined);
  }, [finish, stop]);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(prefersReduced);
    if (prefersReduced) {
      setState("done");
      return stop;
    }
    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    const start = (): void => {
      if (cancelled) return;
      const card = cardRef.current;
      if (!card || typeof IntersectionObserver === "undefined") {
        play();
        return;
      }
      // Wait until the card is on screen, so a card below the fold is not marked before anyone sees it.
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer?.disconnect();
            play();
          }
        },
        { threshold: 0.6 },
      );
      observer.observe(card);
    };
    if (document.fonts?.ready) void document.fonts.ready.then(start);
    else start();
    return () => {
      cancelled = true;
      observer?.disconnect();
      stop();
    };
  }, [play, stop]);

  function replay(): void {
    stop();
    setState("idle");
    requestAnimationFrame(play);
  }

  function pasteMine(): void {
    const target = pasteTargetId ? document.getElementById(pasteTargetId) : null;
    target?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    target?.focus({ preventScroll: true });
  }

  return (
    <section aria-labelledby="sample-title" className="pb-6">
      <h2 id="sample-title" className="sr-only">
        {copy.title}
      </h2>
      {/* Only the card is clipped (its tape and pen reach past the edge); clipping the buttons would cut their focus ring. */}
      <div className="overflow-x-clip px-4 pt-6">
        <div ref={cardRef} data-state={state} className="sample-card relative" onClick={state === "playing" ? finish : undefined}>
          <span className="font-hand absolute left-5 top-2 text-[22px] font-bold leading-tight text-[#7a6a3a]">{SAMPLE_TAG}</span>
          <p className="sample-text">
            {SAMPLE_SEGMENTS.map((seg, i) =>
              seg.kind === "text" ? (
                <span key={i}>{seg.text}</span>
              ) : (
                <span key={i} data-mark className="sample-mark">
                  {seg.text}
                  <span className="sr-only">{` (generic phrase: ${seg.note})`}</span>
                  {seg.style === "strike" ? <span data-strike aria-hidden="true" className="sample-strike" /> : <span data-ring aria-hidden="true" className="sample-ring" />}
                  <span data-note aria-hidden="true" className="sample-note font-hand">
                    {seg.note}
                  </span>
                </span>
              ),
            )}
          </p>
          <span data-stamp className="sample-stamp font-display">
            {SAMPLE_STAMP}
          </span>
          <svg ref={penRef} aria-hidden="true" viewBox="0 0 44 44" className="sample-pen">
            <path d="M4 40 L8 30 L34 4 L40 10 L14 36 Z" fill="var(--ink)" />
            <path d="M4 40 L8 30 L14 36 Z" fill="var(--pen)" />
          </svg>
        </div>
      </div>
      <p className="mt-8 text-base text-muted-foreground">{copy.note}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        {!reduced && (
          <button type="button" onClick={state === "playing" ? finish : replay} className={`${LARGE_OUTLINE_BUTTON} w-full desk:w-auto`}>
            {state === "playing" ? copy.skip : copy.mark}
          </button>
        )}
        {pasteTargetId && (
          <button type="button" onClick={pasteMine} className={`${LARGE_OUTLINE_BUTTON} w-full desk:w-auto`}>
            {copy.paste}
          </button>
        )}
      </div>
    </section>
  );
}
