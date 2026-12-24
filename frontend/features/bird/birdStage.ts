import { birdPainter } from "@/features/bird/drawBird";
import { BirdFlight, PEN_TIP, type Spot } from "@/features/bird/flight";
import { clamp } from "@/features/bird/geometry";
import { inkPath, scribblePoints, strikePoints, type Box, type InkPoint } from "@/features/bird/ink";
import { act, StepQueue, wait, type Step } from "@/features/bird/steps";
import { textInk } from "@/features/bird/textInk";

/** What happens on one screen. Built again, from fresh measurements, whenever it starts or is finished early. */
export interface Scene {
  steps: readonly Step[];
  /** Things that keep moving beside the steps: falling words, a hanging thread. */
  moves?: {
    step(dt: number): void;
    draw(): void;
    /** True when nothing moves any more, so drawing can stop. */
    resting(): boolean;
    /** Straight to where everything comes to rest. */
    settle(): void;
  };
  /** Puts the screen back as it was before the scene. */
  clear?(): void;
}

export type SceneBuilder = (stage: BirdStage) => Scene;

export interface StageOptions {
  scale: number;
  /** Where the bird rests along the sheet's top edge, from 0 to 1. The sheet is `[data-sheet]` in the stage, or the stage itself. */
  perch: number;
  /** Drawing failed midway: take the bird away and show the plain screen. */
  onError: (problem: unknown) => void;
}

const TICK = 1 / 120;
/** A tab that slept doesn't play everything it missed at once. */
const LONGEST_FRAME = 0.1;
/** The bird settles its feathers this long after its last step, then drawing stops. */
const REST_AFTER = 1;
const STRIKE_SECONDS = 0.34;
const WRITE_SECONDS_PER_LETTER = 0.1;
const SCRIBBLE_SECONDS = 1.35;
const PAUSE = 0.12;
const STRIKE_SIZE = 7;
const SVG = "http://www.w3.org/2000/svg";

/** Runs one bird over one sheet: it measures, moves, draws, and stops when there is nothing left to do. */
export class BirdStage {
  readonly bird: BirdFlight;
  readonly scale: number;
  private readonly el: HTMLElement;
  private readonly sheet: Element;
  private readonly layer: SVGSVGElement;
  private readonly ink: SVGGElement;
  private readonly options: StageOptions;
  private readonly paint: (flight: BirdFlight, resting: boolean) => void;
  private readonly queue = new StepQueue();
  private readonly resize: ResizeObserver;
  private build: SceneBuilder = () => ({ steps: [] });
  private scene: Scene = { steps: [] };
  private size = "";
  private frame = 0;
  private last = 0;
  private owed = 0;
  private rested = 0;

  constructor(el: HTMLElement, layer: SVGSVGElement, options: StageOptions) {
    const bird = layer.querySelector<SVGGElement>("[data-bird]");
    const ink = layer.querySelector<SVGGElement>("[data-bird-ink]");
    if (!bird || !ink) throw new Error("BirdStage needs a BirdLayer");
    this.el = el;
    this.sheet = el.querySelector("[data-sheet]") ?? el;
    this.layer = layer;
    this.ink = ink;
    this.options = options;
    this.scale = options.scale;
    this.bird = new BirdFlight(options.scale);
    this.paint = birdPainter(bird);
    // Marks sit on measured text: when the sheet changes size they are drawn again, finished.
    this.resize = new ResizeObserver(() => {
      if (this.size !== "" && this.size !== this.measuredSize()) this.finish();
    });
    this.resize.observe(el);
    // It can grow inside a stage that stays the same size.
    if (this.sheet !== el) this.resize.observe(this.sheet);
  }

  /** `from` "right": flies in from outside the sheet; "perch": already standing; "here": goes on from where it is. */
  play(build: SceneBuilder, from: "right" | "perch" | "here"): void {
    this.build = build;
    this.prepare();
    if (from === "right") this.bird.place({ x: this.width + 190 * this.scale + 60, y: this.perch.y - 150 }, true);
    if (from === "perch") this.bird.place(this.perch);
    // It rests looking at the words.
    const home = [this.flyTo(this.perch), act(() => this.bird.faceLeft())];
    this.queue.load(this.scene.steps.length > 0 || from === "right" ? [...this.scene.steps, ...home] : this.atPerch() ? [] : home);
    this.start();
  }

  /** The finished scene with a still bird, for people who asked for less motion. */
  show(build: SceneBuilder): void {
    this.build = build;
    this.finish();
  }

  /** Everything the scene draws, at once, from fresh measurements. */
  finish(): void {
    this.prepare();
    this.queue.load(this.scene.steps);
    this.queue.finish();
    this.scene.moves?.settle();
    this.bird.place(this.perch);
    this.stop();
    this.draw(true);
  }

  /** A click while the bird is still at work. */
  hurry(): void {
    if (!this.queue.done) this.finish();
  }

  /** True when the bird has nothing to do. */
  get idle(): boolean {
    return this.queue.done;
  }

  /** More work after the scene has started, for a screen the person plays with. */
  add(steps: readonly Step[]): void {
    this.queue.add(steps);
    this.start();
  }

  /** Something beside the bird began to move. */
  wake(): void {
    this.start();
  }

  destroy(): void {
    this.stop();
    this.resize.disconnect();
    this.scene.clear?.();
    this.ink.replaceChildren();
    this.layer.style.visibility = "";
  }

  get width(): number {
    return this.el.offsetWidth;
  }

  get height(): number {
    return this.el.offsetHeight;
  }

  get perch(): Spot {
    if (this.sheet === this.el) return { x: this.width * this.options.perch, y: 0 };
    const { x, y, w } = this.box(this.sheet);
    return { x: x + w * this.options.perch, y };
  }

  /** An element's place on the sheet. */
  box(el: Element | Range): Box {
    return this.toSheet(el.getBoundingClientRect());
  }

  /** One box per wrapped line of an inline element. */
  lines(el: Element): Box[] {
    return [...el.getClientRects()].map((rect) => this.toSheet(rect)).filter((box) => box.w > 1);
  }

  addPath(attributes: Readonly<Record<string, string>> = {}): SVGPathElement {
    const path = document.createElementNS(SVG, "path");
    for (const [name, value] of Object.entries({ fill: "var(--pen)", ...attributes })) path.setAttribute(name, value);
    this.ink.append(path);
    return path;
  }

  flyTo(spot: Spot): Step {
    let going = false;
    return {
      run: () => {
        if (!going) {
          going = true;
          this.bird.flyTo(spot);
        }
        return !this.bird.busy();
      },
      skip: () => {},
    };
  }

  /** Flies to each line and strikes it out. */
  strike(lines: readonly Box[], size = STRIKE_SIZE): Step[] {
    return lines.flatMap((box) => [
      this.flyTo({ x: box.x - 5 - PEN_TIP * this.scale, y: box.y + box.h * 0.88 }),
      this.penLine(strikePoints(box), {
        size,
        taper: 8,
        ground: box.y + box.h * 0.88,
        seconds: STRIKE_SECONDS,
        // Fast off the mark, then slowing: a flick, not a ruler.
        pace: (t) => 1 - Math.pow(1 - t, 2.4),
      }),
      wait(PAUSE),
    ]);
  }

  /** Strikes lines out, then lets their words go: the ink leaves with them. */
  strikeAway(lines: readonly Box[], leave: () => void, size = STRIKE_SIZE): Step[] {
    const before = this.ink.childElementCount;
    const steps = this.strike(lines, size);
    const strokes = [...this.ink.children].slice(before);
    const go = act(() => {
      for (const stroke of strokes) stroke.remove();
      leave();
    });
    return [...steps, go];
  }

  /** Strikes the rest out together, without a visit. */
  strikeAtOnce(lines: readonly Box[], size = STRIKE_SIZE): Step {
    const show = (): void => {
      for (const box of lines) this.addPath({ d: inkPath(strikePoints(box), size, 8) });
    };
    return { run: () => (show(), true), skip: show };
  }

  scribble(box: Box, seed: number): Step[] {
    const ground = box.y + box.h;
    return [
      this.flyTo({ x: box.x - PEN_TIP * this.scale, y: ground }),
      this.penLine(scribblePoints(box, seed), {
        size: this.width < 500 ? 3 : 3.6,
        taper: 0,
        ground,
        seconds: SCRIBBLE_SECONDS,
        pace: (t) => t,
      }),
      wait(PAUSE),
    ];
  }

  /** Writes out a line of handwriting that is already on the sheet, hidden until now. */
  write(el: HTMLElement): Step[] {
    const box = this.box(el);
    const ink = textInk(el, box.w, box.h);
    const seconds = Math.max(1, (el.textContent ?? "").length) * WRITE_SECONDS_PER_LETTER;
    let t = 0;
    el.style.opacity = "0";
    const show = (): void => {
      el.style.opacity = "1";
      el.style.clipPath = "none";
    };
    const writing: Step = {
      run: (dt) => {
        t += dt;
        const done = clamp(t / seconds, 0, 1);
        const x = done * box.w;
        const column = ink.columns[Math.min(ink.columns.length - 1, Math.round(x))];
        if (column) {
          const wave = (1 - Math.cos(x / (box.h * 0.055))) / 2;
          const y = box.y + column.top + (column.bottom - column.top) * wave - (column.gap ? 5 : 0);
          this.bird.penAt(box.x + x, y, box.y + ink.baseline);
        }
        el.style.opacity = "1";
        el.style.clipPath = `inset(-20px ${box.w - x}px -20px -10px)`;
        if (done < 1) return false;
        show();
        this.bird.penUp();
        return true;
      },
      skip: show,
    };
    return [this.flyTo({ x: box.x - PEN_TIP * this.scale, y: box.y + ink.baseline }), writing, wait(PAUSE)];
  }

  private penLine(
    points: readonly InkPoint[],
    pen: { size: number; taper: number; ground: number; seconds: number; pace: (t: number) => number },
  ): Step {
    const path = this.addPath();
    let t = 0;
    return {
      run: (dt) => {
        t += dt;
        const done = clamp(t / pen.seconds, 0, 1);
        const count = Math.max(2, Math.ceil(pen.pace(done) * points.length));
        const tip = points[Math.min(count, points.length) - 1];
        path.setAttribute("d", inkPath(points.slice(0, count), pen.size, pen.taper));
        if (tip) this.bird.penAt(tip[0], tip[1], pen.ground);
        if (done < 1) return false;
        this.bird.penUp();
        return true;
      },
      skip: () => path.setAttribute("d", inkPath(points, pen.size, pen.taper)),
    };
  }

  private prepare(): void {
    this.scene.clear?.();
    this.ink.replaceChildren();
    this.size = this.measuredSize();
    this.scene = this.build(this);
  }

  private atPerch(): boolean {
    return !this.bird.busy() && Math.hypot(this.bird.x - this.perch.x, this.bird.y - this.perch.y) < 1;
  }

  private measuredSize(): string {
    const { width, height } = this.sheet.getBoundingClientRect();
    return [this.width, this.height, width, height].join("x");
  }

  private toSheet(rect: DOMRect): Box {
    const sheet = this.el.getBoundingClientRect();
    // Positioned children start inside the border, so that is where the drawing starts too.
    return { x: rect.left - sheet.left - this.el.clientLeft, y: rect.top - sheet.top - this.el.clientTop, w: rect.width, h: rect.height };
  }

  private start(): void {
    this.rested = 0;
    this.owed = 0;
    this.draw(false);
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.onFrame);
  }

  private stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly onFrame = (now: number): void => {
    this.owed += clamp((now - this.last) / 1000, 0, LONGEST_FRAME);
    this.last = now;
    try {
      for (; this.owed >= TICK; this.owed -= TICK) this.tick();
      const resting = this.rested > REST_AFTER;
      this.draw(resting);
      this.frame = resting ? 0 : requestAnimationFrame(this.onFrame);
    } catch (problem) {
      this.options.onError(problem);
    }
  };

  private tick(): void {
    this.queue.run(TICK);
    this.bird.step(TICK);
    this.scene.moves?.step(TICK);
    const busy = !this.queue.done || this.bird.busy() || this.scene.moves?.resting() === false;
    this.rested = busy ? 0 : this.rested + TICK;
  }

  private draw(resting: boolean): void {
    this.layer.style.visibility = "visible";
    this.paint(this.bird, resting);
    this.scene.moves?.draw();
  }
}
