import { useId, type ReactNode, type RefObject } from "react";
import { BirdArt } from "@/features/bird/BirdArt";
import { TabBar } from "@/features/layout/TabBar";
import { JOURNEY_COLUMN } from "@/features/layout/styles";

const SHORT_TITLE = "max-w-[8.6em] text-[40px] leading-none max-[359px]:text-[36px] max-[359px]:leading-10 md:text-[56px] desk:text-[80px] desk:tracking-normal";
/** From 768px the bird reaches up beside the last line, so the text stops before it. */
const LONG_TITLE = "md:max-w-[424px] desk:max-w-[560px] desk:tracking-normal";
const LONG_TITLE_SIZE = "text-[32px] leading-9 md:text-[40px] md:leading-[44px] desk:text-[56px] desk:leading-[60px]";

interface JourneyScreenProps {
  /** Text, or a question's label. */
  title: ReactNode;
  /** The `h1` takes focus when a step opens (useStepHistory), so screen readers hear the new step. */
  headingRef?: RefObject<HTMLHeadingElement | null>;
  /** A title of any length: smaller, clear of the bird, and the slot grows with it. `very`: more than a few lines, smaller again. */
  longTitle?: boolean | "very";
  /** Where the note goes, on a screen that counts its steps. */
  progress?: ReactNode;
  /** One handwritten line above the headline. With it, the headline must fit one line. */
  note?: string | null;
  /** Helper text in the perch, on screens where the bird doesn't stand there. */
  perch?: ReactNode;
  /** A still bird on the first sheet. Off where a screen brings its own moving bird. */
  bird?: boolean;
  /** The first sheet, then the sections. */
  children: ReactNode;
  /** The one main button, with any links above it. On a desk the screen puts it in its sheet instead (`useDesk`). */
  dock?: ReactNode;
  /** The second column. Only on a desk. */
  aside?: ReactNode;
  /** For things that move across both columns: the element they are measured in, and what is drawn over it. */
  stage?: { ref: RefObject<HTMLDivElement | null>; layer: ReactNode };
  tabs?: boolean;
}

/** The skeleton of every journey screen (DESIGN.md "Layout"): headline slot, perch, first sheet, sections, dock, tabs. */
export function JourneyScreen({ title, headingRef, longTitle = false, progress, note, perch, bird = false, children, dock, aside, stage, tabs = false }: JourneyScreenProps) {
  return (
    // 61px: the header and its hairline. The dock then reaches the bottom of the window on short screens too.
    <div className="journey flex min-h-[calc(100dvh-61px)] flex-col text-lg leading-6 text-foreground">
      <div className={`${JOURNEY_COLUMN} flex flex-1 flex-col`}>
        <div ref={stage?.ref} className={`relative flex flex-1 flex-col ${stage ? "[container-type:inline-size]" : ""} ${aside ? "desk:grid desk:grid-cols-[minmax(0,752fr)_minmax(0,400fr)] desk:gap-12" : ""}`}>
          <div className="flex min-w-0 flex-1 flex-col pt-6 desk:py-12">
            <div className={longTitle ? "min-h-20 md:min-h-28 desk:min-h-40" : "h-20 md:h-28 desk:h-40"}>
              {progress && <div className="flex h-10 items-center justify-between gap-4 md:h-14 desk:h-[72px]">{progress}</div>}
              {note && (
                <p className="truncate font-hand text-[32px] leading-10 text-[var(--pen)] md:leading-[56px] desk:max-w-[560px] desk:text-[40px] desk:leading-[72px]">{note}</p>
              )}
              <h1
                ref={headingRef}
                tabIndex={headingRef && -1}
                className={`text-balance break-words font-display uppercase text-foreground focus:outline-none ${longTitle ? `${LONG_TITLE} ${longTitle === "very" ? "text-2xl leading-7 md:text-[32px] md:leading-9" : LONG_TITLE_SIZE}` : SHORT_TITLE}`}
              >
                {title}
              </h1>
            </div>
            <div className="relative flex h-[72px] items-center desk:h-6 desk:items-end desk:justify-end">
              {perch}
              {bird && (
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="-110 -250 250 256"
                  preserveAspectRatio="xMaxYMax meet"
                  className="pointer-events-none absolute bottom-0 right-4 h-[72px] w-[70px] overflow-visible md:h-[120px] md:w-[117px] desk:right-6 desk:h-[144px] desk:w-[140px]"
                >
                  <BirdArt />
                </svg>
              )}
            </div>
            {children}
            {dock && <div className={`sticky z-10 -mx-6 mt-auto bg-background px-6 pb-6 pt-4 ${tabs ? "bottom-[57px] md:bottom-0" : "bottom-0"}`}>{dock}</div>}
          </div>
          {aside && <aside className="min-w-0 border-l border-[var(--hairline)] py-12 pl-12 [&>section:first-child]:mt-0">{aside}</aside>}
          {stage?.layer}
        </div>
      </div>
      {tabs && <TabBar />}
    </div>
  );
}

/** While the browser's saved work is being read: the tabs stay where they are, and nothing else flashes. */
export function JourneyLoading() {
  return (
    <div aria-busy="true" className="flex min-h-[calc(100dvh-61px)] flex-col">
      <div className="flex-1" />
      <TabBar />
    </div>
  );
}

interface JourneySectionProps {
  title: string;
  /** A link or small buttons at the end of the heading row. */
  action?: ReactNode;
  /** On a desk: a rule above, and the content beside the heading. */
  row?: boolean;
  children: ReactNode;
}

export function JourneySection({ title, action, row = false, children }: JourneySectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`mt-6 ${row ? "desk:mt-8 desk:flex desk:items-start desk:justify-between desk:gap-6 desk:border-t desk:border-[var(--hairline)] desk:pt-4" : ""}`}>
      <div className="flex min-h-[44px] items-center justify-between gap-4">
        <h2 id={id} className="text-lg font-extrabold leading-6 text-foreground">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
