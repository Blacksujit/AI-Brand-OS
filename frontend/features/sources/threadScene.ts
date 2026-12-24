import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { STANDING_BEAK } from "@/features/bird/flight";
import { act, wait, type Step } from "@/features/bird/steps";
import { SwayingThread } from "@/features/bird/swayingThread";
import { threadShape, type Point } from "@/lib/sources/threads";

/** The bird carries this many threads and writes this many notes; the rest appear with them, so nobody waits a minute. */
const CARRIED = 4;
const WRITTEN = 1;

export interface SceneThread {
  /** The page's own path, hidden until the scene hands over. */
  path: SVGPathElement;
  line: number;
  from: Point;
  /** Null for a line with no source: its thread hangs loose. */
  to: Point | null;
}

/** The threads the bird carries: one for each of the first lines, in reading order. */
export function carriedThreads<T extends Pick<SceneThread, "line" | "to">>(threads: readonly T[]): T[] {
  const tied = threads.filter((thread) => thread.to !== null).sort((a, b) => a.line - b.line);
  return tied.filter((thread, i) => tied[i - 1]?.line !== thread.line).slice(0, CARRIED);
}

/**
 * The bird ties each line of the post to what the person said, then asks about a line with no source (spec 038, canvas
 * rows 8 and 15). It draws on its own paths; `handOver` shows the page's, which look the same at rest.
 */
export function threadScene(
  stage: BirdStage,
  threads: readonly SceneThread[],
  notes: readonly HTMLElement[],
  handOver: () => void,
): Scene {
  const drawn: SVGPathElement[] = [];
  const copyPath = (path: SVGPathElement): SVGPathElement => {
    const copy = stage.addPath({
      fill: "none",
      stroke: "var(--pen)",
      "stroke-linecap": "round",
      "stroke-width": getComputedStyle(path).strokeWidth,
    });
    drawn.push(copy);
    return copy;
  };
  const moving: { thread: SwayingThread; copy: SVGPathElement; held: boolean }[] = [];
  const beak = { x: STANDING_BEAK.x * stage.scale, y: STANDING_BEAK.y * stage.scale };

  const carried = carriedThreads(threads);
  const carries = carried.flatMap(({ path, from, to }): Step[] => {
    if (!to) return [];
    const shape = threadShape(from, to);
    const item = { thread: new SwayingThread(from, to, shape), copy: copyPath(path), held: true };
    return [
      stage.flyTo({ x: from.x - beak.x, y: from.y - beak.y }),
      act(() => void moving.push(item)),
      // Down a phone's lane it stays left of the thread, inside the screen.
      stage.flyTo({ x: shape === "lane" ? to.x - 8 : to.x - beak.x, y: to.y - beak.y }),
      act(() => {
        item.held = false;
        item.thread.tie();
      }),
      wait(0.12),
    ];
  });
  const showRest = act(() => {
    for (const { path } of threads.filter((thread) => !carried.includes(thread))) copyPath(path).setAttribute("d", path.getAttribute("d") ?? "");
  });
  const show = act(() => notes.slice(WRITTEN).forEach((note) => (note.style.opacity = "1")));
  const settled = (): boolean => moving.every(({ thread }) => thread.resting());

  return {
    steps: [
      ...carries,
      showRest,
      ...notes.slice(0, WRITTEN).flatMap((note) => stage.write(note)),
      show,
      { run: settled, skip: () => {} },
      act(() => {
        handOver();
        drawn.forEach((path) => path.remove());
      }),
    ],
    moves: {
      step: (dt) => {
        for (const { thread, held } of moving) {
          if (held) thread.hold(stage.bird.beak());
          thread.step(dt);
        }
      },
      draw: () => {
        for (const { thread, copy } of moving) if (copy.isConnected) copy.setAttribute("d", thread.path());
      },
      resting: settled,
      // The page's own threads are showing by now.
      settle: () => void moving.splice(0),
    },
    clear: () => {
      for (const note of notes) note.removeAttribute("style");
    },
  };
}
