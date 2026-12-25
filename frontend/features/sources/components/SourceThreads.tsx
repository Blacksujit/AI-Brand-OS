"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { flushSync } from "react-dom";
import { BirdLayer } from "@/features/bird/components/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import type { PostLine, SourceCard } from "@/lib/sources/postLines";
import { laneOffset, loosePath, threadPath, type Point } from "@/lib/sources/threads";
import { journeyBird } from "@/features/layout/bird";
import { useDesk } from "@/features/layout/useDesk";
import { SOURCES_COPY } from "@/features/sources/copy";
import { OUTLINE_BUTTON } from "@/features/redpen/styles";

interface SourceThreadsProps {
  lines: readonly PostLine[];
  cards: readonly SourceCard[];
  onCut: (line: PostLine) => void;
  /** The bird tied these threads before (the person is back from the text box): show them at once. */
  drawn: boolean;
  onDrawn: () => void;
}

type Picked = { kind: "line" | "card"; index: number } | null;

interface Thread {
  key: string;
  line: number;
  card: number | null;
  from: Point;
  /** Null when the thread hangs loose. */
  to: Point | null;
  path: string;
}

/** On a desk the stage also holds the cards, so the sheet's right end is near its middle. */
const DESK_PERCH = { desktop: 0.4975, phone: 0.84 };
const LOOSE_LENGTH = 48;
/** Up to this many lines the sheet keeps the drawing's wide rows; a longer post closes up. */
const ROOMY_LINES = 4;
/** On a phone the threads share one narrow strip: past this many cards they are drawn thin and the cards close up. */
const ROOMY_CARDS = 5;
const DOT = "pointer-events-none absolute h-[9px] w-[9px] rounded-full bg-foreground";
const LINE_TEXT = "block w-full break-words text-left py-3 text-lg leading-6 text-foreground desk:py-0 desk:text-2xl desk:leading-8";

/** Draws after layout, but not while rendering on the server. */
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The thread paths, measured from the dots and redrawn whenever a box on the stage changes size. */
function useThreads(stageRef: RefObject<HTMLDivElement | null>, lines: readonly PostLine[], cards: readonly SourceCard[]): Thread[] {
  const [threads, setThreads] = useState<Thread[]>([]);
  useBrowserLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (): void => {
      const origin = stage.getBoundingClientRect();
      const centre = (name: string): Point | null => {
        const box = stage.querySelector(`[data-dot="${name}"]`)?.getBoundingClientRect();
        return box ? { x: box.x + box.width / 2 - origin.x, y: box.y + box.height / 2 - origin.y } : null;
      };
      const next: Thread[] = [];
      cards.forEach((card, c) => {
        const to = centre(`card-${c}`);
        for (const line of card.lines) {
          const from = centre(`line-${line}-${c}`);
          if (from && to) next.push({ key: `${line}-${card.key}`, line, card: c, from, to, path: threadPath(from, to) });
        }
      });
      lines.forEach((line, index) => {
        const from = line.flagged ? centre(`line-${index}-loose`) : null;
        if (from) next.push({ key: `loose-${line.text}`, line: index, card: null, from, to: null, path: loosePath(from, LOOSE_LENGTH) });
      });
      setThreads(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    stage.querySelectorAll("[data-box]").forEach((box) => observer.observe(box));
    return () => observer.disconnect();
  }, [stageRef, lines, cards]);
  return threads;
}

/**
 * The finished post with a red thread from each line to the person's own words (spec 038, canvas row 15), tied by the bird. Beside the
 * sheet on a wide screen; under it, last card first, on a phone, where each card has its own lane.
 */
export function SourceThreads({ lines, cards, onCut, drawn, onDrawn }: SourceThreadsProps) {
  const id = useId();
  const desk = useDesk();
  const [picked, setPicked] = useState<Picked>(null);
  const pathsRef = useRef<SVGGElement>(null);
  const [tied, setTied] = useState(drawn);
  const tiedRef = useRef(drawn);
  const bird = useBirdScene<HTMLDivElement>({
    scene: "threads",
    ...journeyBird(desk),
    ...(desk && { perch: DESK_PERCH }),
    perched: drawn,
    load: async () => {
      const { threadScene } = await import("@/features/sources/threadScene");
      return (stage: BirdStage): Scene => {
        const paths = pathsRef.current?.children;
        // Tied once, the threads are the page's own: a cut line or a new width moves them without the bird.
        if (tiedRef.current || !paths) return { steps: [] };
        const now = latest.current.flatMap((thread, i) => {
          const path = paths[i];
          return path instanceof SVGPathElement ? [{ ...thread, path }] : [];
        });
        const notes = [...(bird.stageRef.current?.querySelectorAll<HTMLElement>("[data-says-who]") ?? [])];
        return threadScene(stage, now, notes, () => {
          tiedRef.current = true;
          // In the same frame, or the threads would blink between the bird's copy and the page's.
          flushSync(() => setTied(true));
          onDrawn();
        });
      };
    },
  });
  const threads = useThreads(bird.stageRef, lines, cards);
  const latest = useRef(threads);
  latest.current = threads;
  const shown = tied || bird.phase === "off";
  const cardsOf = (line: number): number[] => cards.flatMap((card, c) => (card.lines.includes(line) ? [c] : []));
  const lineOn = (line: number): boolean =>
    picked !== null && (picked.kind === "line" ? picked.index === line : (cards[picked.index]?.lines.includes(line) ?? false));
  const cardOn = (card: number): boolean =>
    picked !== null && (picked.kind === "card" ? picked.index === card : (cards[card]?.lines.includes(picked.index) ?? false));
  const threadOn = (thread: Thread): boolean =>
    picked === null || (picked.kind === "line" ? thread.line === picked.index : thread.card === picked.index);
  const pick = (kind: "line" | "card", index: number): void =>
    setPicked((now) => (now?.kind === kind && now.index === index ? null : { kind, index }));
  const roomy = lines.length <= ROOMY_LINES ? "desk:min-h-[136px]" : "";
  const crowded = cards.length > ROOMY_CARDS;
  const cardGap = crowded ? "gap-3" : "gap-8";
  const lane = (card: number): CSSProperties => ({ "--lane": `${laneOffset(card, cards.length)}px` }) as CSSProperties;

  return (
    <div
      ref={bird.stageRef}
      className="relative desk:grid desk:grid-cols-[minmax(0,700fr)_minmax(0,100fr)_minmax(0,400fr)]"
    >
      <div
        aria-hidden="true"
        className="hidden border border-foreground bg-[var(--sheet)] desk:col-start-1 desk:block"
        style={{ gridRow: `1 / span ${lines.length}` }}
      />
      <ol
        role="list"
        aria-label={SOURCES_COPY.postLabel}
        className="border border-foreground bg-[var(--sheet)] py-1 pl-4 pr-[72px] desk:contents"
      >
        {lines.map((line, i) => {
          const from = cardsOf(i);
          return (
            <li key={`${i}-${line.text}`} className="desk:contents">
              <div
                data-box
                className={`relative desk:col-start-1 desk:py-6 desk:pl-8 desk:pr-[72px] ${roomy}`}
                style={{ gridRow: i + 1 }}
              >
                {from.length > 0 ? (
                  <button
                    type="button"
                    aria-pressed={picked?.kind === "line" && picked.index === i}
                    aria-describedby={from.map((c) => `${id}-card-${c}`).join(" ")}
                    onClick={() => pick("line", i)}
                    className={`${LINE_TEXT} underline decoration-2 underline-offset-[5px] ${lineOn(i) ? "decoration-[var(--pen)]" : "decoration-transparent hover:decoration-[var(--hairline)]"}`}
                  >
                    {line.text}
                  </button>
                ) : (
                  <p className={LINE_TEXT}>{line.text}</p>
                )}
                {from.map((c) => (
                  <span
                    key={c}
                    aria-hidden="true"
                    data-dot={`line-${i}-${c}`}
                    style={lane(c)}
                    className={`${DOT} right-[calc(var(--lane)-72px)] top-5 desk:right-6 desk:top-[35px]`}
                  />
                ))}
                {line.flagged && (
                  <span
                    aria-hidden="true"
                    data-dot={`line-${i}-loose`}
                    className={`${DOT} right-[-12px] top-5 desk:right-6 desk:top-[35px]`}
                  />
                )}
              </div>
              {line.flagged && (
                <div className="pb-3 desk:col-start-3 desk:pb-6 desk:pt-4" style={{ gridRow: i + 1 }}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 desk:flex-col desk:items-start desk:gap-y-2">
                    <p
                      data-says-who
                      className={`font-hand text-[32px] font-bold leading-10 text-[var(--pen)] desk:text-[40px] desk:leading-[48px] ${shown ? "" : "opacity-0"}`}
                    >
                      {SOURCES_COPY.saysWho}
                    </p>
                    <button
                      type="button"
                      aria-label={SOURCES_COPY.cutLabel(line.text)}
                      onClick={() => {
                        setPicked(null);
                        onCut(line);
                      }}
                      className={OUTLINE_BUTTON}
                    >
                      {SOURCES_COPY.cut}
                    </button>
                  </div>
                  <p className="mt-2 text-base leading-6 text-muted-foreground">{SOURCES_COPY.noSource(line.items)}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className={`mt-12 flex flex-col-reverse ${cardGap} empty:hidden desk:contents`}>
        {lines.map((_, i) => {
          // A card sits on the row of the first line that uses it.
          const here = cards.flatMap((card, c) => (card.lines[0] === i ? [{ card, c }] : []));
          if (here.length === 0) return null;
          return (
            <div
              key={i}
              className={`flex flex-col-reverse ${cardGap} desk:col-start-3 desk:flex-col desk:gap-4 desk:pb-6 desk:pt-4`}
              style={{ gridRow: i + 1 }}
            >
              {here.map(({ card, c }) => (
                <div key={card.key} data-box className="relative" style={lane(c)}>
                  <button
                    type="button"
                    id={`${id}-card-${c}`}
                    aria-pressed={picked?.kind === "card" && picked.index === c}
                    onClick={() => pick("card", c)}
                    className={`block min-h-[48px] w-[calc(100%-72px)] border border-foreground bg-[var(--sheet)] px-4 py-3 text-left text-foreground transition-shadow desk:w-full ${cardOn(c) ? "shadow-[5px_5px_0_var(--ink)]" : ""}`}
                  >
                    <span className={cardOn(c) || card.said === null ? "block text-base leading-6 text-muted-foreground" : "sr-only"}>{SOURCES_COPY.cardLabel(card.kind, card.said !== null)}</span>
                    {card.said !== null && (
                      <span className={`block break-words font-hand text-2xl font-bold leading-6 ${cardOn(c) ? "" : "line-clamp-4"}`}>
                        {card.said}
                      </span>
                    )}
                    {cardOn(c) && card.asked && (
                      <span className="mt-2 block break-words text-base leading-6 text-muted-foreground">{SOURCES_COPY.asked(card.asked)}</span>
                    )}
                  </button>
                  <span
                    aria-hidden="true"
                    data-dot={`card-${c}`}
                    className={`${DOT} right-[var(--lane)] top-5 desk:left-[-16px] desk:right-auto`}
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <g ref={pathsRef} className={shown ? "" : "invisible"}>
          {threads.map((thread) => (
            <path
              key={thread.key}
              d={thread.path}
              pathLength={1}
              fill="none"
              stroke="var(--pen)"
              strokeLinecap="round"
              className={`pen-draw transition-opacity desk:stroke-[3px] ${crowded && picked === null ? "stroke-[1.25px]" : "stroke-[3px]"}`}
              opacity={threadOn(thread) ? 1 : 0.25}
            />
          ))}
        </g>
      </svg>
      <BirdLayer layerRef={bird.layerRef} />
    </div>
  );
}
