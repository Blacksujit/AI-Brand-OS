"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { flushSync } from "react-dom";
import { BirdLayer } from "@/features/bird/BirdLayer";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene } from "@/features/bird/useBirdScene";
import type { PostLine, SourceCard } from "@/lib/sources/postLines";
import { laneOffset, loosePath, threadPath, type Point } from "@/lib/sources/threads";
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

const BIRD_SCALE = { desktop: 0.34, phone: 0.28 };
/** Over the sheet, clear of the cards. */
const PERCH = { desktop: 0.277, phone: 0.5 };
const LOOSE_LENGTH = 48;
/** Up to this many lines the sheet keeps the drawing's wide rows; a longer post closes up. */
const ROOMY_LINES = 4;
/** On a phone the threads share one narrow strip: past this many cards they are drawn thin and the cards close up. */
const ROOMY_CARDS = 5;
const DOT = "pointer-events-none absolute h-[9px] w-[9px] rounded-full bg-foreground";
const LINE_TEXT = "block w-full break-words text-left text-[18px] leading-[1.45] text-foreground md:text-[21px]";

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
  const [picked, setPicked] = useState<Picked>(null);
  const pathsRef = useRef<SVGGElement>(null);
  const [tied, setTied] = useState(drawn);
  const tiedRef = useRef(drawn);
  const bird = useBirdScene<HTMLDivElement>({
    scene: "threads",
    scale: BIRD_SCALE,
    perch: PERCH,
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
  const roomy = lines.length <= ROOMY_LINES ? "md:min-h-[136px]" : "";
  const crowded = cards.length > ROOMY_CARDS;
  const cardGap = crowded ? "gap-3" : "gap-10";
  const lane = (card: number): CSSProperties => ({ "--lane": `${laneOffset(card, cards.length)}px` }) as CSSProperties;

  return (
    <div
      ref={bird.stageRef}
      className="relative mt-[84px] md:mt-[92px] md:grid md:grid-cols-[minmax(0,540fr)_minmax(0,136fr)_minmax(0,300fr)]"
    >
      <div
        aria-hidden="true"
        className="hidden border border-foreground bg-[var(--sheet)] md:col-start-1 md:block"
        style={{ gridRow: `1 / span ${lines.length}` }}
      />
      <ol
        role="list"
        aria-label={SOURCES_COPY.postLabel}
        className="border border-foreground bg-[var(--sheet)] pb-3.5 pl-[18px] pr-[62px] pt-1.5 md:contents"
      >
        {lines.map((line, i) => {
          const from = cardsOf(i);
          return (
            <li key={`${i}-${line.text}`} className="md:contents">
              <div
                data-box
                className={`relative py-[9px] md:col-start-1 md:pb-5 md:pl-9 md:pr-[64px] md:pt-7 ${roomy}`}
                style={{ gridRow: i + 1 }}
              >
                {from.length > 0 ? (
                  <button
                    type="button"
                    aria-pressed={picked?.kind === "line" && picked.index === i}
                    aria-describedby={from.map((c) => `${id}-card-${c}`).join(" ")}
                    onClick={() => pick("line", i)}
                    className={`${LINE_TEXT} min-h-[44px] underline decoration-2 underline-offset-[5px] md:min-h-0 ${lineOn(i) ? "decoration-[var(--pen)]" : "decoration-transparent hover:decoration-[var(--hairline)]"}`}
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
                    className={`${DOT} right-[calc(var(--lane)-62px)] top-[18px] md:right-[18px] md:top-[41px]`}
                  />
                ))}
                {line.flagged && (
                  <span
                    aria-hidden="true"
                    data-dot={`line-${i}-loose`}
                    className={`${DOT} right-[-18px] top-[18px] md:right-[18px] md:top-[41px]`}
                  />
                )}
              </div>
              {line.flagged && (
                <div className="pb-3 md:col-start-3 md:pb-5 md:pt-5" style={{ gridRow: i + 1 }}>
                  <div className="flex flex-wrap items-center gap-x-[18px] gap-y-1 md:flex-col md:items-start md:gap-y-2">
                    <p
                      data-says-who
                      className={`font-hand text-[32px] font-bold leading-[1.1] text-[var(--pen)] md:text-[42px] ${shown ? "" : "opacity-0"}`}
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
                  <p className="mt-2 text-sm text-muted-foreground">{SOURCES_COPY.noSource(line.items)}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className={`mt-14 flex flex-col-reverse ${cardGap} empty:hidden md:contents`}>
        {lines.map((_, i) => {
          // A card sits on the row of the first line that uses it.
          const here = cards.flatMap((card, c) => (card.lines[0] === i ? [{ card, c }] : []));
          if (here.length === 0) return null;
          return (
            <div
              key={i}
              className={`flex flex-col-reverse ${cardGap} md:col-start-3 md:flex-col md:gap-4 md:pb-5 md:pt-3.5`}
              style={{ gridRow: i + 1 }}
            >
              {here.map(({ card, c }) => (
                <div key={card.key} data-box className="relative" style={lane(c)}>
                  <button
                    type="button"
                    id={`${id}-card-${c}`}
                    aria-pressed={picked?.kind === "card" && picked.index === c}
                    onClick={() => pick("card", c)}
                    className={`block min-h-[66px] w-[calc(100%-62px)] border border-foreground bg-[var(--sheet)] px-4 pb-2.5 pt-2 text-left text-foreground transition-shadow md:min-h-[70px] md:w-full ${cardOn(c) ? "shadow-[5px_5px_0_var(--ink)]" : ""}`}
                  >
                    <span className="block text-[15px] leading-[1.3] text-muted-foreground">{SOURCES_COPY.cardLabel(card.kind, card.said !== null)}</span>
                    {card.said !== null && (
                      <span className={`block break-words font-hand text-[24px] font-bold leading-[1.1] md:text-[25px] ${cardOn(c) ? "" : "line-clamp-4"}`}>
                        {card.said}
                      </span>
                    )}
                    {cardOn(c) && card.asked && (
                      <span className="mt-1.5 block break-words text-[15px] leading-[1.3] text-muted-foreground">{SOURCES_COPY.asked(card.asked)}</span>
                    )}
                  </button>
                  <span
                    aria-hidden="true"
                    data-dot={`card-${c}`}
                    className={`${DOT} right-[var(--lane)] top-[26px] md:left-[-16px] md:right-auto md:top-[27px]`}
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
              className={`pen-draw transition-opacity md:stroke-[3px] ${crowded && picked === null ? "stroke-[1.25px]" : "stroke-[3px]"}`}
              opacity={threadOn(thread) ? 1 : 0.25}
            />
          ))}
        </g>
      </svg>
      <BirdLayer layerRef={bird.layerRef} />
    </div>
  );
}
