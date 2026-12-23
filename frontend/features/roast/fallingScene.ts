import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { act, type Step } from "@/features/bird/steps";
import { fallPlan, WordPile, type Shift } from "@/features/roast/wordPile";

/** Thin enough that a struck word which stays in the post can still be read. */
const PEN_SIZE = 3;

/** Each word of a mark, as a range over the page's own text. */
function wordRanges(mark: HTMLElement): Range[] {
  const text = mark.firstChild;
  if (!(text instanceof Text)) return [];
  return [...text.data.matchAll(/\S+/g)].map((match) => {
    const range = document.createRange();
    range.setStart(text, match.index);
    range.setEnd(text, match.index + match[0].length);
    return range;
  });
}

/**
 * The bird strikes the filler, and the struck words fall to the bottom of the sheet (spec 038, canvas row 7). What falls is
 * a copy in `pile`: the post itself keeps its words, hidden in the gaps, so it still wraps, copies and reads aloud the same.
 */
export function fallingScene(stage: BirdStage, marks: readonly HTMLElement[], pile: HTMLElement): Scene {
  const world = new WordPile(stage.width, stage.height);
  const loose: { copy: HTMLElement; shift: () => Shift }[] = [];
  const items = marks.map((mark) => ({
    mark,
    lines: stage.lines(mark),
    words: wordRanges(mark).map((range) => ({ text: range.toString(), box: stage.box(range) })),
  }));
  const plan = fallPlan(items.map(({ words }) => words.length));

  const drop = (dropped: typeof items): void => {
    const words = dropped.flatMap((item) => item.words);
    const shifts = world.drop(words.map(({ box }) => box));
    words.forEach(({ text, box }, i) => {
      const shift = shifts[i];
      if (!shift) return;
      const copy = document.createElement("span");
      copy.className = "fallen-word";
      copy.textContent = text;
      Object.assign(copy.style, { left: `${box.x}px`, top: `${box.y}px`, lineHeight: `${box.h}px` });
      pile.append(copy);
      loose.push({ copy, shift });
    });
    for (const { mark } of dropped) mark.dataset.fallen = "";
  };

  const visits = items.flatMap((item, i): Step[] => {
    if (!plan[i]?.visited) return [];
    return plan[i]?.falls ? stage.strikeAway(item.lines, () => drop([item]), PEN_SIZE) : stage.strike(item.lines, PEN_SIZE);
  });
  const rest = items.filter((_, i) => !plan[i]?.visited);
  const falling = rest.filter((item) => plan[items.indexOf(item)]?.falls);
  const staying = rest.filter((item) => !falling.includes(item));

  return {
    steps: [...visits, act(() => drop(falling)), stage.strikeAtOnce(staying.flatMap(({ lines }) => lines), PEN_SIZE)],
    moves: {
      step: (dt) => world.step(dt),
      draw: () => {
        for (const { copy, shift } of loose) {
          const { x, y, angle } = shift();
          copy.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${angle.toFixed(3)}rad)`;
        }
      },
      resting: () => world.resting(),
      settle: () => world.settle(),
    },
    clear: () => {
      pile.replaceChildren();
      for (const mark of marks) delete mark.dataset.fallen;
    },
  };
}
